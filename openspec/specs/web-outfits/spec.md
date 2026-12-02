# web-outfits Specification

## Purpose
The screens where a person gets an outfit for an occasion, sees it on a 2D doll with the reason it was chosen, asks for another one, likes, saves and wears it, and finds the outfits they saved.

## Requirements

### Requirement: The outfits are reached from the desktop
The client SHALL offer an outfits shortcut on the desktop that opens the outfit screen, and the outfit screen SHALL lead back to the desktop when closed.

#### Scenario: The shortcut
- **GIVEN** a signed-in person on the desktop
- **WHEN** they use the outfits shortcut
- **THEN** the outfit screen opens

#### Scenario: The outfit screen leads back to the desktop
- **GIVEN** a person on the outfit screen
- **WHEN** they press back
- **THEN** the desktop opens

### Requirement: An outfit is made for a chosen occasion
The client SHALL let the person choose an occasion, keep the choice in the address, ask the API for an outfit for it, and show the outfit's items, or a line saying no outfit can be made from what they have.

#### Scenario: An outfit for work
- **GIVEN** a person on the outfit screen
- **WHEN** they choose work and ask for an outfit
- **THEN** the API is asked for an outfit for work
- **AND** the outfit's items are shown on the doll
- **AND** the address holds the occasion

#### Scenario: Nothing to make an outfit from
- **GIVEN** a wardrobe the API makes no outfit from
- **WHEN** an outfit is asked for
- **THEN** a line says no outfit can be made yet

#### Scenario: A failed request
- **WHEN** the API cannot be reached while asking for an outfit
- **THEN** an error dialog says so

### Requirement: An outfit says why it was chosen
The client SHALL show beside the outfit a line for each component of its score, and SHALL show "MIS-MATCH" when the total is below zero.

#### Scenario: The reason
- **GIVEN** an outfit whose color scores 0.75 and formality 1
- **WHEN** it is shown
- **THEN** a line for color and a line for formality are shown with their scores

#### Scenario: A mismatch
- **GIVEN** an outfit whose total is below zero
- **WHEN** it is shown
- **THEN** "MIS-MATCH" is shown

### Requirement: Another one is another outfit
The client SHALL ask for another outfit for the same occasion with every outfit already shown on this screen sent as seen.

#### Scenario: Two in a row
- **GIVEN** an outfit was shown
- **WHEN** the person asks for another one twice
- **THEN** the second request sends the first outfit as seen
- **AND** the third sends both earlier outfits

### Requirement: An outfit can be liked, saved and worn
The client SHALL let the person like or dislike the outfit shown, pressing the same choice again to take it back; save and unsave it; and say they wore it today, after which the screen says the date it was recorded for and links to that day of the diary.

#### Scenario: Like, then take it back
- **GIVEN** an outfit with no reaction
- **WHEN** the person presses like, then like again
- **THEN** the API is told `like`, then no reaction
- **AND** the like button shows whether it is pressed

#### Scenario: Save
- **GIVEN** an outfit that is not saved
- **WHEN** the person saves it
- **THEN** the API is asked to save it
- **AND** the button now offers to unsave

#### Scenario: Wore it today
- **GIVEN** an outfit
- **WHEN** the person says they wore it today
- **THEN** the API is asked to record it
- **AND** the screen says it was recorded for the date the API answered
- **AND** it links to that day of the diary

### Requirement: An outfit can be made around an item
The client SHALL offer, on the card of an item in the wardrobe, to make an outfit with it, which opens the outfit screen and asks for outfits that hold that item.

#### Scenario: From the card
- **GIVEN** the card of an item in the wardrobe
- **WHEN** the person asks for an outfit with it
- **THEN** the outfit screen opens
- **AND** the API is asked for an outfit that must include the item

#### Scenario: Not for an archived item
- **GIVEN** the card of an archived item
- **WHEN** it is shown
- **THEN** there is no offer to make an outfit with it

### Requirement: Saved outfits can be found again
The client SHALL list the person's saved outfits a page at a time and open each one, with its doll, reason and the same actions, at its own address.

#### Scenario: The saved list
- **GIVEN** a person with two saved outfits
- **WHEN** they open the saved outfits
- **THEN** both are listed
- **AND** opening one shows it at its own address

#### Scenario: Someone else's outfit
- **WHEN** the address of an outfit the API answers 404 for is opened
- **THEN** the not-found screen is shown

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

### Requirement: Outerwear can be taken off the doll
The client SHALL offer, under a doll wearing outerwear, a checkbox that is ticked by default and, when unticked, stops drawing the outerwear while leaving the rest of the outfit on the doll; it SHALL not offer the checkbox for an outfit without outerwear on the doll.

#### Scenario: Taking the coat off
- **GIVEN** a doll wearing a coat over a top
- **WHEN** the person unticks the outerwear checkbox
- **THEN** the coat is no longer on the doll
- **AND** the top still is

#### Scenario: Putting it back
- **GIVEN** a doll with its outerwear taken off
- **WHEN** the person ticks the checkbox again
- **THEN** the coat is on the doll again

#### Scenario: No outerwear, no checkbox
- **GIVEN** an outfit of a top and a bottom
- **WHEN** it is drawn
- **THEN** there is no outerwear checkbox

### Requirement: The doll stands on a backdrop its outfit shows against
The client SHALL draw the doll on one of a light, a middle and a dark backdrop, choosing for each outfit the one whose weakest contrast with the main colour of each item on the doll is the strongest, and SHALL use the light one when no item on the doll has colours.

#### Scenario: A white top on a dark backdrop
- **GIVEN** an outfit whose top is mostly white
- **WHEN** it is drawn on the doll
- **THEN** the backdrop is the dark one

#### Scenario: Black clothes on a light backdrop
- **GIVEN** an outfit of black items
- **WHEN** it is drawn on the doll
- **THEN** the backdrop is the light one

#### Scenario: No colours known
- **GIVEN** an outfit whose items have no colours
- **WHEN** it is drawn on the doll
- **THEN** the backdrop is the light one

### Requirement: The mannequin can be hidden
The client SHALL offer, under the doll, a checkbox that is ticked by default and, when unticked, stops drawing the mannequin while leaving every item where it was on its backdrop. It SHALL remember the choice on the device and apply it to every doll it draws, the diary's included.

#### Scenario: Hiding the mannequin
- **GIVEN** a doll wearing a top
- **WHEN** the person unticks the mannequin checkbox
- **THEN** the mannequin is not drawn
- **AND** the top is still where it was

#### Scenario: The choice is remembered
- **GIVEN** a person who hid the mannequin
- **WHEN** another doll is drawn on the same device
- **THEN** it is drawn without the mannequin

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
