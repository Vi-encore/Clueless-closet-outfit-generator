# Spec Delta

## ADDED Requirements

### Requirement: A diary entry is deleted by its owner
The API SHALL answer `DELETE /diary/:id` by removing the signed-in person's own entry and its photo, SHALL put each of the outfit's items' wear count down by one and its last worn moment back to its latest remaining wear or null, SHALL keep the outfit, and SHALL answer 404 for an entry that is not theirs.

#### Scenario: Deleted
- **GIVEN** an outfit worn today, with a photo
- **WHEN** its owner deletes today's entry
- **THEN** the response status is 204
- **AND** the day has no entry, the photo is gone from storage, and the outfit can still be read

#### Scenario: The counts follow
- **GIVEN** an item worn on two days in two outfits
- **WHEN** the later entry is deleted
- **THEN** the item's wear count is 1
- **AND** its last worn moment is the earlier wear

#### Scenario: The only wear
- **GIVEN** an item worn once
- **WHEN** that entry is deleted
- **THEN** the item's wear count is 0 and it was never worn

#### Scenario: Somebody else's entry
- **WHEN** a person deletes an entry of another person
- **THEN** the response status is 404
- **AND** the entry is kept
