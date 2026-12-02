# CampusOrbit

CampusOrbit is a web-based platform designed to simplify campus event management and student engagement. It helps organizers create and publish events while enabling students to discover activities, register, check in, and receive certificates.

## Overview

CampusOrbit provides a responsive, client-side interface with a modular structure. The project separates HTML structure, CSS styling, and JavaScript behavior to improve maintainability and make future feature development easier.

## Key Features

- **Role-Based Access** — Support for Super Admin, College Admin, Club Moderator, and Student roles.
- **Event Management** — Create, publish, and manage Hackathons, Fests, Workshops, and other campus events.
- **Smart Registration** — Register participants automatically and promote waitlisted students when a seat becomes available.
- **QR Check-In** — Generate a unique QR code for each student and scan registrations for fast attendance verification.
- **Automatic Certificates** — Generate PDF certificates for eligible attendees.
- **Team Registration** — Form Hackathon teams using invitation codes.
- **Responsive Interface** — Deliver a consistent experience across desktop and mobile devices.

## Technology Stack

- **HTML5** — Application structure and semantic content
- **CSS3** — Responsive layout and modular component styling
- **JavaScript** — Client-side interactions and application logic

## Repository Structure

```text
CampusOrbit/
├── index.html       # Primary application entry point
├── style/           # Stylesheets for layout and components
├── script/          # Client-side logic and feature modules
└── process/         # Project documentation and workflow assets
```

## Getting Started

### Prerequisites

- A modern web browser
- Git

### Run Locally

```bash
git clone https://github.com/2007saurabh/CampusOrbit.git
cd CampusOrbit
```

Open `index.html` directly in a browser, or start a local server:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Usage

1. Select or sign in with the appropriate role.
2. Create an event and provide its details.
3. Publish the event for students.
4. Students register or join the waitlist.
5. Organizers verify attendance with QR check-in.
6. Eligible participants receive certificates.

## Project Roadmap

- Add persistent backend storage
- Improve authentication and authorization
- Add notifications and event reminders
- Introduce organizer analytics
- Expand automated testing and accessibility support

## Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make and test your changes.
4. Submit a pull request with a clear description.

## License

No license is currently specified. A license must be added before reuse or redistribution can be considered open source.

## Author

Maintained by [2007saurabh](https://github.com/2007saurabh).
