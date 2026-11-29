# Spec Delta

## ADDED Requirements

### Requirement: An item keeps the marks of its body
The system SHALL let the owner set where an item's body starts and ends across its cut-out, as shares of its width with the left before the right and at least a tenth apart, or clear the marks with null, SHALL answer the marks with the item, and SHALL clear them when the item gets a different cut-out.

#### Scenario: Marks are kept
- **GIVEN** an item of the signed-in person
- **WHEN** they patch it with body marks of `{ left: 0.3, right: 0.7 }`
- **THEN** the answer and every later read of the item carry those marks

#### Scenario: Marks the wrong way round
- **WHEN** the owner patches an item with body marks of `{ left: 0.6, right: 0.4 }`
- **THEN** the answer is 400 naming the field
- **AND** the item's marks are unchanged

#### Scenario: Marks cleared
- **GIVEN** an item with body marks
- **WHEN** the owner patches it with body marks of null
- **THEN** the item has no marks

#### Scenario: A new cut-out
- **GIVEN** an item with body marks
- **WHEN** the owner patches it with a different cut-out
- **THEN** the item has no marks
