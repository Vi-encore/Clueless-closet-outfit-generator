# Spec Delta

## ADDED Requirements

### Requirement: An item can be fitted on the doll
The client SHALL offer, on the card of an item with a cut-out that the doll wears, a fitting screen showing the item alone on the person's base, SHALL let it be moved by dragging or by the arrow keys and sized and tilted with sliders, SHALL save the fit, and SHALL return it to auto-fit on request.

#### Scenario: From the card
- **GIVEN** a top with a cut-out
- **WHEN** its owner chooses to fit it from its card
- **THEN** the fitting screen shows that top on the doll

#### Scenario: Nothing to fit
- **GIVEN** an item without a cut-out, or an accessory
- **WHEN** its card is open
- **THEN** no fitting is offered

#### Scenario: Moved, sized and saved
- **GIVEN** the fitting screen of a top
- **WHEN** the person moves it right with the arrow key, makes it larger and saves
- **THEN** the API is sent a fit with a positive shift across and a scale above 1

#### Scenario: Back to auto-fit
- **GIVEN** the fitting screen of a top with a fit
- **WHEN** the person returns it to auto-fit and saves
- **THEN** the API is sent a fit of null

#### Scenario: A failed save
- **GIVEN** the API refuses the fit
- **WHEN** the person saves
- **THEN** a dialog says it failed
