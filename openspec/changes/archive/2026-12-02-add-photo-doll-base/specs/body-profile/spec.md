# Spec Delta

## ADDED Requirements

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
