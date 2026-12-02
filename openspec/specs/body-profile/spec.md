# body-profile Specification

## Purpose
Covers a person's body profile on the API: their measurements, the mannequin's skin tone and which doll base to draw, read and replaced by their owner alone and never shown to anybody else.

## Requirements

### Requirement: A body profile is read by its owner
The API SHALL answer `GET /body` with the signed-in person's height, bust, waist, hips, shoulder width and leg length in centimetres, skin tone and doll base, answering every measurement and the skin tone null and the base `default` when nothing was saved yet.

#### Scenario: Nothing saved yet
- **GIVEN** a person who never saved a profile
- **WHEN** they read it
- **THEN** the response status is 200
- **AND** every measurement and the skin tone are null, and the base is `default`

#### Scenario: Signing in is required
- **WHEN** somebody not signed in reads `/body`
- **THEN** the response status is 401

### Requirement: A body profile is replaced by its owner
The API SHALL answer `PUT /body` by replacing the signed-in person's profile with what was sent, a missing measurement saved as null, and SHALL refuse with 400, naming the field, a measurement outside its range in `BODY_LIMITS`, a skin tone that is not `#rrggbb`, or a base not in `DOLL_BASES`.

#### Scenario: Measurements are saved
- **GIVEN** a person with no profile
- **WHEN** they save a height of 168, a waist of 66 and the base `measured`
- **THEN** reading their profile answers those, with every other measurement null

#### Scenario: Saving again replaces
- **GIVEN** a saved height of 168 and waist of 66
- **WHEN** the person saves a height of 170 alone
- **THEN** the height is 170 and the waist is null

#### Scenario: A measurement out of range is refused
- **WHEN** the person saves a height of 400
- **THEN** the response status is 400
- **AND** `errors` names `heightCm`

#### Scenario: A skin tone that is not a colour is refused
- **WHEN** the person saves the skin tone `beige`
- **THEN** the response status is 400

### Requirement: A body profile belongs to its owner alone
The API SHALL keep a person's profile apart from everybody else's, answering on `/body` only the caller's own, and SHALL delete it with the account.

#### Scenario: Another person's profile is not read
- **GIVEN** another person who saved a height of 180
- **WHEN** this person reads their own profile
- **THEN** their height is null

#### Scenario: Deleted with the account
- **GIVEN** a person with a saved profile
- **WHEN** their account is deleted
- **THEN** no profile of theirs remains

### Requirement: A body profile can hold a base photo
The API SHALL give the signed-in person an upload URL for a base photo under their own key, SHALL keep a photo with its size, anchors and turn when `PUT /body` sends one, answering it on `GET /body` with a short-lived link, SHALL delete the old file when the photo is replaced or cleared, and SHALL refuse the `photo` base without a photo.

#### Scenario: A photo is kept
- **GIVEN** a photo uploaded to a key the API gave this person
- **WHEN** they save it with its size, anchors and the base `photo`
- **THEN** reading their profile answers the photo with a link, its size and its anchors

#### Scenario: Someone else's key
- **WHEN** a person saves a photo with a key given to somebody else
- **THEN** the response status is 400

#### Scenario: The photo base needs a photo
- **WHEN** a person saves the base `photo` with no photo
- **THEN** the response status is 400

#### Scenario: Anchors out of order
- **WHEN** a person saves a photo whose waist is above its shoulders
- **THEN** the response status is 400

#### Scenario: A photo cleared
- **GIVEN** a saved photo
- **WHEN** the person saves their profile with no photo
- **THEN** the profile has no photo
- **AND** the file is deleted from storage
