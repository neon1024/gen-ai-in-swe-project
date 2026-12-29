package com.ubb.genai.eventlifecycle.shared.ports;

import com.ubb.genai.eventlifecycle.shared.domain.LifecycleEvent;

/** Tells event authoring about cancellations and completions, which lifecycle decides. */
public interface AuthoringStatePort {

    /** Call in the transaction that changed the event or its activities, so both copies change together. */
    void stateChanged(LifecycleEvent event);
}
