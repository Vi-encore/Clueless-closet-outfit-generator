# Spec Delta

## ADDED Requirements

### Requirement: An item's body can be marked
The client SHALL show, on the fitting screen of an item other than shoes, its cut-out with a line where its body starts and where it ends, SHALL let each be moved with a slider that keeps them in order, SHALL save the marks with the fit, and SHALL clear them on request.

#### Scenario: Marked and saved
- **GIVEN** the fitting screen of a top
- **WHEN** the person moves the left mark to 30% and the right mark to 70% and saves
- **THEN** the API is sent body marks of `{ left: 0.3, right: 0.7 }`

#### Scenario: The doll follows the marks
- **GIVEN** the fitting screen of a top
- **WHEN** the person moves the marks closer together
- **THEN** the top on the doll gets wider

#### Scenario: Marks cleared
- **GIVEN** the fitting screen of a top with body marks
- **WHEN** the person clears the marks and saves
- **THEN** the API is sent body marks of null

#### Scenario: Shoes
- **GIVEN** the fitting screen of shoes
- **THEN** no marks are offered
