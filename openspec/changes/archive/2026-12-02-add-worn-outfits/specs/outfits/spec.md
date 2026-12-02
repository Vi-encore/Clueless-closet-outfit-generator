# Spec Delta

## ADDED Requirements

### Requirement: Worn outfits are listed, the latest first
The API SHALL answer `GET /outfits/worn` with the signed-in person's outfits that have at least one diary entry, the most recently worn first, each with how many days it was worn and the last of them, a page at a time, and SHALL list nobody else's.

#### Scenario: The worn list
- **GIVEN** one outfit worn on 1 and 10 November and another worn on 5 November
- **WHEN** the person reads their worn outfits
- **THEN** the first is listed first, worn 2 times, last on 10 November
- **AND** the second is listed after it, worn once

#### Scenario: Not worn, not listed
- **GIVEN** an outfit that was saved but never worn
- **WHEN** the person reads their worn outfits
- **THEN** it is not listed

#### Scenario: Paged
- **GIVEN** more worn outfits than a page holds
- **WHEN** the person reads the next page with the cursor of the first
- **THEN** the rest are listed, none twice
