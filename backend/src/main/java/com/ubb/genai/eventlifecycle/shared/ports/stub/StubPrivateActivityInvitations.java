package com.ubb.genai.eventlifecycle.shared.ports.stub;

import java.util.UUID;

import com.ubb.genai.eventlifecycle.shared.ports.PrivateActivityInvitations;
import org.springframework.stereotype.Component;

/**
 * Stub: replace with the real implementation from jose03pedro at reconciliation.
 */
@Component
public class StubPrivateActivityInvitations implements PrivateActivityInvitations {

    @Override
    public boolean isInvited(UUID activityId, UUID userId) {
        return false;
    }
}
