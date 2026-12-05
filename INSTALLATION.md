
# Installing Hobbylog on Windows

This guide explains how to install and get started with Hobbylog on a Windows computer.

## 1. Download Hobbylog

Download the latest Windows installer from the project's [GitHub Releases](https://github.com/sruthi-va/hobbylog/releases) page.

Choose one of the available installers:

- **NSIS (.exe):** Recommended for most users.
- **MSI (.msi):** Alternative Windows installer.

If you're downloading directly from the repository owner, you can also use the installer provided with the project.

## 2. Install the Application

1. Open the downloaded installer.
2. Follow the installation prompts.
3. Allow Windows to complete the installation.
4. Launch Hobbylog from the Windows Start Menu or desktop shortcut, if available.

No separate Node.js, Rust, or development tools are required to run the installed application.

## 3. Getting Started

Once Hobbylog opens:

1. Visit **Hobbies** to create your first hobby.
2. Open **Timer** and select a hobby.
3. Choose Pomodoro for structured focus sessions or Stopwatch for open-ended tracking.
4. Visit **Dashboard** to explore your tracked activity and statistics.
5. Use **History** to review and manage your sessions.

## 4. Data Storage and Backups

Hobbylog stores your hobbies, sessions, and timer information locally in a SQLite database.

You can manage your data through **Settings**:

- **Export full backup:** Save your application data as a JSON file.
- **Restore from backup:** Replace your current application data with a previously exported backup.
- **Export CSV:** Export your session history from the History page.

Keep backup files somewhere safe, especially before reinstalling or moving to another computer.

## 5. Updating Hobbylog

When a new version becomes available:

1. Download the latest installer from GitHub Releases.
2. Close Hobbylog.
3. Run the new installer.
4. Launch the updated application.

Export a backup before updating if you want an additional copy of your data.

## 6. Troubleshooting

**Windows displays a security warning**

Windows may display a warning when running an application that is not widely recognized. Only proceed if you downloaded the installer from the official project release source.

**The application does not launch**

Try restarting Windows and launching Hobbylog again. If the problem continues, report it through the project's GitHub Issues page.

**Your data appears missing**

Check whether you're using the same Windows account and installation. If you have a JSON backup, you can use the Restore feature in Settings.

---

For development setup and technical details, see [README.md](README.md).
