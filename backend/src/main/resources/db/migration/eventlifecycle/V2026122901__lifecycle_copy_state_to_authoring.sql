-- Repairs events that were cancelled or completed before lifecycle copied its state back to authoring.
UPDATE event_authoring.activity a
SET cancelled = TRUE
FROM lifecycle_activity l
WHERE l.id = a.id AND l.state = 'CANCELLED' AND NOT a.cancelled;

UPDATE event_authoring.activity a
SET cancelled = TRUE
FROM lifecycle_event l
WHERE l.id = a.event_id AND l.state = 'CANCELLED' AND NOT a.cancelled;

UPDATE event_authoring.event e
SET state = l.state, version = e.version + 1
FROM lifecycle_event l
WHERE l.id = e.id AND e.state = 'PUBLISHED' AND l.state IN ('CANCELLED', 'COMPLETED');
