# Spec Delta

## ADDED Requirements

### Requirement: A day's entry can be deleted
The client SHALL offer, on each entry of a diary day, to delete it after a confirmation, SHALL then show the day without it and ask again for the month, the memories, the statistics and the wardrobe, and SHALL show a failure in a dialog.

#### Scenario: Deleted
- **GIVEN** a day with two entries
- **WHEN** the person deletes one and confirms
- **THEN** the API is asked to delete that entry
- **AND** the day shows only the other

#### Scenario: Not confirmed
- **WHEN** the person cancels the confirmation
- **THEN** nothing is deleted

#### Scenario: A failed delete
- **GIVEN** the API refuses the delete
- **WHEN** the person confirms
- **THEN** a dialog says it failed
- **AND** the entry is still shown
