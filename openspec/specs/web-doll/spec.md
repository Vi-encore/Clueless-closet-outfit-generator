# web-doll Specification

## Purpose
Covers the doll's body in the client: a mannequin made from a person's measurements, the "Моя лялька" screen where they enter them and choose the base, and every doll drawn on the base they chose.

## Requirements

### Requirement: A mannequin is made from measurements
The client SHALL make a mannequin from a body profile, placing the shoulder, waist, hip and ankle lines at fractions of the height and widening each with its circumference, SHALL fill any measurement left empty with a typical value, and SHALL keep the lines in order from the shoulders down.

#### Scenario: Wider hips, wider hip line
- **GIVEN** two profiles alike but for hips of 90 and 110
- **WHEN** a mannequin is made from each
- **THEN** the second's hip line is wider
- **AND** their shoulder lines are the same

#### Scenario: Nothing entered
- **WHEN** a mannequin is made from an empty profile
- **THEN** it has every line, in order from the shoulders down

#### Scenario: Longer legs, higher hips
- **GIVEN** two profiles alike but for a leg length of 75 and 90
- **WHEN** a mannequin is made from each
- **THEN** the second's waist line is higher

### Requirement: "Моя лялька" is reached from the desktop
The client SHALL offer a shortcut on the desktop that opens "Моя лялька", which shows the person's saved profile, and SHALL lead back to the desktop when it is closed.

#### Scenario: The shortcut
- **GIVEN** a signed-in person on the desktop
- **WHEN** they use the shortcut
- **THEN** "Моя лялька" opens with their saved measurements

#### Scenario: Back to the desktop
- **WHEN** the person presses back on "Моя лялька"
- **THEN** the desktop opens

### Requirement: Measurements change the preview as they are entered
The client SHALL offer, for each measurement, a slider and a number that stop at its limits, SHALL let a measurement be left empty, and SHALL redraw the preview mannequin from what is entered before anything is saved.

#### Scenario: The preview follows the slider
- **GIVEN** "Моя лялька" on the measured base
- **WHEN** the person moves the hips slider up
- **THEN** the preview's outline changes without saving

#### Scenario: A number past its limit is not taken
- **WHEN** the person types a height of 300
- **THEN** saving is not offered until it is within its limits

### Requirement: The profile is saved
The client SHALL save the measurements, the skin tone and the base with `PUT /body` when the person saves, and SHALL show a failure in a dialog.

#### Scenario: Saved
- **GIVEN** a height of 168, hips of 98 and the measured base entered
- **WHEN** the person saves
- **THEN** the API is sent those, with every other measurement null

#### Scenario: A failed save
- **GIVEN** the API refuses the profile
- **WHEN** the person saves
- **THEN** a dialog says it failed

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
