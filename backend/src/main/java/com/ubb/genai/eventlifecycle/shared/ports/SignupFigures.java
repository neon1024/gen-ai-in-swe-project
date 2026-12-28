package com.ubb.genai.eventlifecycle.shared.ports;

/** Signup counts of an activity. */
public record SignupFigures(int confirmed, int waitlisted, int cancelled, int attended) {
}
