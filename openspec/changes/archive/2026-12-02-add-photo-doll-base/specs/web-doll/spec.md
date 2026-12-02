# Spec Delta

## ADDED Requirements

### Requirement: The body's lines are found on a photo
The client SHALL turn the landmarks of a pose into the doll's anchors, the shoulders and hips from their joints, the waist between them, the ankles and feet from theirs, SHALL say how far the body's midline is from the photo's middle, and SHALL fall back to typical proportions when no pose was found.

#### Scenario: A standing pose
- **GIVEN** the landmarks of a person standing straight
- **WHEN** anchors are made from them
- **THEN** the shoulders are above the waist and the waist above the ankles
- **AND** the shoulder line is wider than the distance between the shoulder joints

#### Scenario: No pose
- **WHEN** anchors are made with no landmarks
- **THEN** they are typical proportions, in order

### Requirement: A base photo is taken on "Моя лялька"
The client SHALL offer, when the `photoDollBase` flag is on, a photo base on "Моя лялька": a full-length photo chosen or taken under tips on how to take it, its background cut out, the body's lines found and drawn on it as markers to drag or move with the arrow keys, the photo turned to stand straight, all saved with the profile.

#### Scenario: Taken and saved
- **GIVEN** "Моя лялька" with the flag on
- **WHEN** the person chooses a photo and saves on the photo base
- **THEN** the photo is uploaded
- **AND** the API is sent the photo's key, size and anchors with the base `photo`

#### Scenario: A marker moved
- **GIVEN** a photo with its markers
- **WHEN** the person moves the waist marker down with the arrow key
- **THEN** the saved waist is lower

#### Scenario: Straightened
- **GIVEN** a base photo
- **WHEN** the person turns it 3 degrees and saves
- **THEN** the API is sent the photo with a turn of 3 degrees
- **AND** every doll draws it turned so

#### Scenario: The flag off
- **GIVEN** the `photoDollBase` flag off
- **THEN** "Моя лялька" offers no photo base

## MODIFIED Requirements

### Requirement: Every doll stands on the chosen base
The client SHALL draw every doll, on the outfit screen, in the diary and in the memories, on the person's photo when their base is `photo`, on the measured mannequin when it is `measured` and on the standard one otherwise, placing items by that base's anchors, and SHALL fill a drawn figure with the person's skin tone when one is chosen.

#### Scenario: The outfit on the measured mannequin
- **GIVEN** a saved profile on the measured base with hips of 110
- **WHEN** an outfit is shown
- **THEN** its doll is drawn from the measured mannequin
- **AND** its bottom is placed on that mannequin's hip line

#### Scenario: The standard mannequin by default
- **GIVEN** a person with no profile
- **WHEN** an outfit is shown
- **THEN** its doll is the standard mannequin

#### Scenario: The skin tone
- **GIVEN** a saved profile with a skin tone
- **WHEN** an outfit is shown
- **THEN** its doll's figure is filled with that tone

#### Scenario: The outfit on the photo
- **GIVEN** a saved profile on the photo base
- **WHEN** an outfit is shown
- **THEN** its doll is the person's photo
- **AND** its top is placed on the photo's shoulder line
