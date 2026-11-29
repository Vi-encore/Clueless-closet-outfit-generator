# Spec Delta

## MODIFIED Requirements

### Requirement: The doll wears the outfit
The client SHALL draw a mannequin and place each item's cut-out on it by slot — a top from the shoulders, a bottom from the waist, a one-piece from the shoulders, outerwear from the shoulders over the rest, shoes at the feet — as wide as its line times the allowance for its type, or with its marked body as wide as its line times the body allowance, then moved, sized and tilted by the item's own fit, keeping each image's proportions, and SHALL show an item without a cut-out beside the doll.

#### Scenario: A top sits on the shoulders
- **GIVEN** a top's cut-out
- **WHEN** it is placed on the doll
- **THEN** its top edge is on the shoulder line and it is centred on the doll
- **AND** its width is the shoulders' width times the sleeve allowance

#### Scenario: Proportions are kept
- **GIVEN** a cut-out on the doll
- **WHEN** it is drawn
- **THEN** it is given a position and a width but no height, so its proportions are its own

#### Scenario: Layers
- **GIVEN** an outfit of outerwear, a top, a bottom and shoes
- **WHEN** it is drawn
- **THEN** the bottom is under the top, the top under the outerwear, and the shoes on top of all

#### Scenario: No cut-out
- **GIVEN** an outfit holding an item with no cut-out
- **WHEN** it is drawn
- **THEN** that item's photograph is shown beside the doll, not on it

#### Scenario: A narrower type
- **GIVEN** a tank top and a T-shirt
- **WHEN** each is placed on the doll
- **THEN** the tank top is narrower

#### Scenario: An item's own fit
- **GIVEN** a top with a fit of scale 1.2, shifted right by 0.1
- **WHEN** it is placed on the doll
- **THEN** it is 1.2 times its auto-fit width
- **AND** its centre is right of the doll's centre by a tenth of the shoulder line

#### Scenario: A marked body
- **GIVEN** a top whose body is marked from 0.3 to 0.6 of its picture
- **WHEN** it is placed on the doll
- **THEN** that part of the picture is as wide as the shoulders times the body allowance
- **AND** the middle of that part is on the doll's centre
