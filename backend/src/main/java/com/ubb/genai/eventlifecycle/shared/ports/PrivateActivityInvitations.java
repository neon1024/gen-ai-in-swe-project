package com.ubb.genai.eventlifecycle.shared.ports;

import java.util.UUID;

/** Invitations to private activities. */
public interface PrivateActivityInvitations {

    boolean isInvited(UUID activityId, UUID userId);
}
