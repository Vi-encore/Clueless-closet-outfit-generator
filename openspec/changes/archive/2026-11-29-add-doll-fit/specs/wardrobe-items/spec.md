# Spec Delta

## ADDED Requirements

### Requirement: An item keeps its fit on the doll
The system SHALL let the owner set an item's fit on the doll (a shift across and down, a size and a tilt, each within its limits) or clear it with null, SHALL answer the fit with the item, and SHALL clear it when the item gets a different cut-out.

#### Scenario: A fit is kept
- **GIVEN** an item of the signed-in person
- **WHEN** they patch it with a fit of `{ x: 0.1, y: -0.05, scale: 1.2, rotation: 5 }`
- **THEN** the answer and every later read of the item carry that fit

#### Scenario: A fit past its limits
- **WHEN** the owner patches an item with a scale of 5
- **THEN** the answer is 400 naming the field
- **AND** the item's fit is unchanged

#### Scenario: Back to auto-fit
- **GIVEN** an item with a fit
- **WHEN** the owner patches it with a fit of null
- **THEN** the item has no fit

#### Scenario: A new cut-out
- **GIVEN** an item with a fit
- **WHEN** the owner patches it with a different cut-out
- **THEN** the item has no fit
