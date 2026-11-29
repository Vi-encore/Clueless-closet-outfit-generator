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
