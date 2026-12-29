package com.ubb.genai.eventlifecycle.lifecycle.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.ubb.genai.eventlifecycle.EventLifecycleFixtures;
import com.ubb.genai.eventlifecycle.MutableClock;
import com.ubb.genai.eventlifecycle.TestClockConfiguration;
import com.ubb.genai.eventlifecycle.shared.domain.ActivityVisibility;
import com.ubb.genai.eventlifecycle.shared.domain.LifecycleEvent;
import com.ubb.genai.eventlifecycle.shared.persistence.LifecycleEventRepository;
import com.ubb.genai.eventlifecycle.shared.ports.EventRole;
import com.ubb.genai.eventlifecycle.shared.ports.EventTeamDirectory;
import com.ubb.genai.events.authoring.domain.AuthoringActivity;
import com.ubb.genai.events.authoring.domain.AuthoringEvent;
import com.ubb.genai.events.authoring.domain.EventState;
import com.ubb.genai.events.authoring.persistence.AuthoringEventRepository;
import com.ubb.genai.organizations.persistence.ActiveEventOwnerRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

/** A cancellation or completion must also reach the authoring copy, which My events and organizations read. */
@SpringBootTest
@Import(TestClockConfiguration.class)
class AuthoringStateSyncTest {

    // In 2020, as in EventCompletionServiceTest, so completion only selects this class's event.
    private static final Instant START = Instant.parse("2020-06-01T10:00:00Z");

    @Autowired
    private EventCancellationService cancellation;

    @Autowired
    private EventCompletionService completion;

    @Autowired
    private LifecycleEventRepository events;

    @Autowired
    private AuthoringEventRepository authoring;

    @Autowired
    private ActiveEventOwnerRepository activeOwners;

    @Autowired
    private MutableClock clock;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private DataSource dataSource;

    @MockitoBean
    private EventTeamDirectory team;

    private final UUID orgId = UUID.randomUUID();
    private final UUID owner = UUID.randomUUID();
    private UUID eventId;
    private UUID first;
    private UUID second;

    @BeforeEach
    void setUp() {
        clock.setInstant(START.minus(Duration.ofDays(1)));
        LifecycleEvent event = events.saveAndFlush(EventLifecycleFixtures.publishedEvent(
                orgId, START, Duration.ofHours(1), ActivityVisibility.PUBLIC, ActivityVisibility.PUBLIC));
        eventId = event.getId();
        first = event.getActivities().get(0).getId();
        second = event.getActivities().get(1).getId();
        when(team.roleOf(any(), any())).thenReturn(Optional.empty());
        when(team.roleOf(eventId, owner)).thenReturn(Optional.of(EventRole.OWNER));
        jdbc.update("""
                insert into event_authoring.event (id, organization_ref, owner_subject, title, description,
                    category, state, created_at, published_at, version)
                select id, organization_id::text, ?, title, description, category, state, published_at,
                    published_at, 1 from lifecycle_event where id = ?
                """, owner.toString(), eventId);
        jdbc.update("""
                insert into event_authoring.activity (id, event_id, title, description, starts_at, ends_at,
                    start_offset_seconds, end_offset_seconds, location, capacity, visibility, cancelled, created_at)
                select id, event_id, title, 'Details', starts_at, ends_at, 0, 0, 'Room', 10, visibility, false,
                    starts_at from lifecycle_activity where event_id = ?
                """, eventId);
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("delete from event_authoring.activity where event_id = ?", eventId);
        jdbc.update("delete from event_authoring.event where id = ?", eventId);
        events.deleteById(eventId);
    }

    private AuthoringEvent authored() {
        return authoring.findById(eventId).orElseThrow();
    }

    @Test
    @DisplayName("US-21 a cancelled event is cancelled for authoring and no longer counts as active for its owner")
    void us21_cancellingEventReachesAuthoring() {
        assertThat(activeOwners.hasActiveOwnedEvents(orgId, owner)).isTrue();

        cancellation.cancelEvent(eventId, Optional.of(owner));

        assertThat(authored().state()).isEqualTo(EventState.CANCELLED);
        assertThat(authored().activities()).hasSize(2).allMatch(AuthoringActivity::cancelled);
        assertThat(authored().version()).isEqualTo(2);
        assertThat(activeOwners.hasActiveOwnedEvents(orgId, owner)).isFalse();
    }

    @Test
    @DisplayName("US-20 a cancelled activity is cancelled for authoring; the last one also cancels the event (BR-04)")
    void us20_cancellingActivitiesReachesAuthoring() {
        cancellation.cancelActivity(first, Optional.of(owner));

        assertThat(authored().state()).isEqualTo(EventState.PUBLISHED);
        assertThat(authored().activities()).filteredOn(AuthoringActivity::cancelled)
                .extracting(AuthoringActivity::id).containsExactly(first);
        assertThat(authored().version()).isEqualTo(2);

        cancellation.cancelActivity(second, Optional.of(owner));

        assertThat(authored().state()).isEqualTo(EventState.CANCELLED);
        assertThat(authored().activities()).allMatch(AuthoringActivity::cancelled);
    }

    @Test
    @DisplayName("US-23 a completed event is completed for authoring and its activities are not cancelled")
    void us23_completionReachesAuthoring() {
        clock.setInstant(START.plus(Duration.ofDays(1)));

        completion.completeEndedEvents();

        assertThat(authored().state()).isEqualTo(EventState.COMPLETED);
        assertThat(authored().activities()).noneMatch(AuthoringActivity::cancelled);
    }

    @Test
    @DisplayName("The migration repairs events cancelled before the fix and leaves the others alone")
    void migrationRepairsStaleAuthoringRows() {
        jdbc.update("update lifecycle_activity set state = 'CANCELLED' where id = ?", first);
        runRepair();
        assertThat(authored().state()).isEqualTo(EventState.PUBLISHED);
        assertThat(authored().activities()).filteredOn(AuthoringActivity::cancelled)
                .extracting(AuthoringActivity::id).containsExactly(first);

        jdbc.update("update lifecycle_event set state = 'CANCELLED' where id = ?", eventId);
        jdbc.update("update lifecycle_activity set state = 'CANCELLED' where event_id = ?", eventId);
        runRepair();
        assertThat(authored().state()).isEqualTo(EventState.CANCELLED);
        assertThat(authored().activities()).allMatch(AuthoringActivity::cancelled);
    }

    private void runRepair() {
        new ResourceDatabasePopulator(new ClassPathResource(
                "db/migration/eventlifecycle/V2026122901__lifecycle_copy_state_to_authoring.sql")).execute(dataSource);
    }
}
