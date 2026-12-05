# AutoLab 3D

**An interactive 3D car configurator built with Angular, Three.js and Tailwind CSS.**

AutoLab 3D is a frontend portfolio project that combines real-time 3D rendering, vehicle customization and responsive interface design to deliver an immersive automotive experience.

## Features

### Interactive 3D Experience

- Real-time 3D vehicle rendering
- 360° horizontal rotation
- Interactive zoom controls
- Dynamic camera framing
- Realistic lighting, reflections and shadows
- Asphalt environment

### Vehicle Customization

- Exterior paint colors
- Glossy, matte and metallic paint finishes
- Wheel colors and finishes
- Customizable LED underglow
- Adjustable window tint
- Single and double racing stripes
- Independent customization state for each vehicle during the session

### Additional Features

- Animated vehicle performance metrics
- One-click PNG screenshot capture
- Responsive desktop, tablet and mobile layouts
- Animated customization panels
- Touch-friendly controls
- Loading progress and error handling
- Reduced motion support for interface animations

## Tech Stack

| Technology      | Purpose                           |
| --------------- | --------------------------------- |
| Angular         | Application framework             |
| TypeScript      | Application logic and type safety |
| Three.js        | Real-time 3D rendering            |
| Tailwind CSS    | Styling and responsive design     |
| Angular Signals | Reactive state management         |
| Lucide          | Interface icons                   |
| glTF / GLB      | 3D vehicle assets                 |
| glTF Transform  | 3D asset optimization             |
| Vercel          | Deployment platform               |

## Project Architecture

The application follows a modular, feature-based architecture with a clear separation between interface components, application state and 3D rendering logic.

- **Core** — Vehicle data, shared models and vehicle management.
- **Components** — Configurator interface, customization controls, vehicle navigation and performance metrics.
- **Services** — Reactive configuration state and interface management.
- **Three.js modules** — Scene management, camera controls, model loading, material customization, decals, lighting and resource disposal.

## Getting Started

### Prerequisites

- Node.js
- npm

### Installation

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
cd autolab-3d
```

Install the dependencies:

```bash
npm install
```

Start the development server:

```bash
npm start
```

Open the application at:

```text
http://localhost:4200
```

### Production Build

```bash
npm run build
```

## Project Goals

AutoLab 3D was developed to explore and demonstrate:

- Modern Angular development
- Interactive 3D web experiences
- Reactive application architecture
- Advanced material customization
- Responsive UI/UX design
- Performance-conscious asset management
- Integration between Angular and Three.js

The application is entirely frontend-based and does not require a backend, database or authentication system.

## 3D Assets & Credits

The vehicle models used in this project were sourced from Sketchfab.

All third-party assets remain subject to their respective licenses and ownership rights.

The original assets have been adapted for interactive visualization, including material adjustments, model normalization and, where applicable, texture optimization.

Modified assets remain subject to their applicable original license conditions, including ShareAlike requirements where applicable.

## Disclaimer

AutoLab 3D is an independent portfolio project developed for educational and demonstrative purposes, without direct monetization.

The project is not affiliated with, endorsed by or sponsored by any automotive manufacturer.

All vehicle designs, trademarks, logos and third-party assets belong to their respective rights holders.

## Author

Developed as a personal frontend development portfolio project.

---

**Built with Angular, Three.js and Tailwind CSS.**
