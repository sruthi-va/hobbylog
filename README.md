
# Hobbylog

A local-first desktop application for tracking time spent on hobbies and personal interests.

Hobbylog helps you build a better understanding of how you spend your free time through focus timers, session tracking, and visual analytics.

## Features

- **Hobby Management:** Create, customize, edit, and archive hobbies.
- **Pomodoro Timer:** Focus sessions with configurable durations, short breaks, and long breaks.
- **Stopwatch:** Track open-ended hobby sessions.
- **Activity Heatmap:** Explore your activity through a GitHub-inspired yearly contribution graph.
- **Dashboard:** View weekly, monthly, and yearly statistics, hobby breakdowns, and recent activity.
- **Analytics:** Compare hobbies, explore activity trends, and filter by date range.
- **Session History:** Review, edit, delete, and manually log sessions.
- **CSV Export:** Export filtered session history.
- **Data Backup:** Export and restore your hobbies, sessions, and timer state.
- **Desktop Notifications:** Receive notifications when focus sessions finish.
- **Local-First Storage:** Keep your data stored locally using SQLite.

## Screenshots

Screenshots coming soon.

## Tech Stack

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Application logic |
| Tauri 2 | Desktop application framework |
| SQLite | Local database |
| Vite | Frontend build tooling |
| CSS | Styling |
| Lucide React | Icons |
| Recharts | Data visualization |
| Vitest | Testing |

## Getting Started

### Prerequisites

To run Hobbylog in development, install:

- [Node.js](https://nodejs.org/)
- npm
- [Rust](https://www.rust-lang.org/tools/install)
- Windows development prerequisites for Tauri, including Microsoft C++ Build Tools and WebView2.

### Development Setup

Clone the repository:

```bash
git clone https://github.com/sruthi-va/hobbylog.git
cd hobbylog
```

Install dependencies:

```bash
npm install
```

Launch the desktop application:

```bash
npx tauri dev
```

### Build

Build the frontend:

```bash
npm run build
```

Build the Windows desktop application and installers:

```bash
npx tauri build
```

The generated Windows installers can be found in:

```text
src-tauri/target/release/bundle/
```

### Testing

Run the test suite:

```bash
npm run test:run
```

## Project Structure

```text
hobbylog/
├── src/
│   ├── components/
│   ├── features/
│   │   ├── dashboard/
│   │   ├── heatmap/
│   │   ├── history/
│   │   ├── hobbies/
│   │   ├── settings/
│   │   └── timer/
│   ├── hooks/
│   ├── lib/
│   └── types/
├── src-tauri/
│   ├── icons/
│   └── src/
├── package.json
└── README.md
```

## Data and Privacy

Hobbylog is designed as a local-first application. Hobby information and tracking sessions are stored locally in a SQLite database on your device.

You can export your session history as CSV or create a full JSON backup from Settings.

## Installation

For instructions on installing the Windows desktop application, see [INSTALLATION.md](INSTALLATION.md).

## License

To be determined.
