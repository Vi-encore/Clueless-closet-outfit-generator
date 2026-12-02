# Spec Delta

## ADDED Requirements

### Requirement: Worn outfits can be found again
The client SHALL offer worn outfits beside the saved ones, listing them a page at a time, the most recently worn first, each with its last day and how many times it was worn, and opening each at its own address with the same actions.

#### Scenario: The worn list
- **GIVEN** a person with two worn outfits
- **WHEN** they open the worn outfits
- **THEN** both are listed, each with its last day and its count
- **AND** opening one shows it at its own address

#### Scenario: Nothing worn yet
- **GIVEN** a person who never wore an outfit
- **WHEN** they open the worn outfits
- **THEN** a line says nothing was worn yet
