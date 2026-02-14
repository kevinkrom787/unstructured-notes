# Unstructured Notes - Chrome Extension

A minimalist, feature-rich todo list and note-taking Chrome extension with categories, focus timer, and Slack export.

## Features

### 📋 Todo Management
- Create, edit, and delete todos
- Multi-line todos (Shift+Enter for new lines)
- Pin important tasks to keep them at top
- Auto-clickable URLs in todo text
- Simple markdown support (**bold**, *italic*, [links](url))

### 🏷️ Categories
- 4 customizable categories with color-coded badges
- Filter todos by category
- Easy category renaming via settings

### ⏱️ Focus Timer
- Pomodoro timer (15/25/45 minute presets)
- Session tracking
- Visual progress indicator
- Completion sounds

### 📊 Slack Export
- Export Teradata category tasks to formatted Slack message
- Shows completed tasks (this week) and active tasks
- One-click copy to clipboard
- Professional markdown formatting

### 📞 Call Notes
- Dedicated view for customer call notes
- Pre-populated qualification framework template
- Multi-line support with bullet formatting
- Optimized for LLM post-processing
- Auto-save as you type

### 🎨 Customization
- Dark mode support
- Sound toggle
- Customizable categories
- Keyboard shortcuts

## Installation

1. Clone this repository
2. Open Chrome and navigate to \`chrome://extensions/\`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the extension directory

## Usage

### Adding Todos
- Type in the input field and press Enter
- Press Shift+Enter for multi-line todos
- Click the pin button to mark as priority
- Select a category from the dropdown

### Categories
- Select a category from the dropdown before adding a todo
- Filter todos by clicking category tabs
- Edit category names via the ⚙️ Categories button

### Slack Export
- Click "📊 Export" button
- Toggle which sections to include
- Click "Copy to Clipboard"
- Paste into Slack

### Call Notes
- Switch to "📞 Call Notes" view
- Take notes using the qualification framework template
- Press Shift+Enter for new lines within notes
- Use Shift+Enter in textarea for bullets
- Click "Copy Notes" to grab for LLM processing
- Click "Reset Template" to start fresh

## Keyboard Shortcuts

- **Enter**: Add/save todo
- **Shift+Enter**: New line within todo or notes
- **Cmd/Ctrl+Enter**: Quick add todo
- **Escape**: Clear input or close modals

To set up global keyboard shortcut to open extension:
1. Go to \`chrome://extensions/shortcuts\`
2. Find "Unstructured Notes"
3. Set your preferred shortcut (e.g., Alt+Shift+T)

## Storage

All data is stored locally using Chrome's \`storage.local\` API:
- Todos persist across browser sessions
- Categories are customizable and saved
- Call notes auto-save as you type
- Timer session counts tracked per day
- Completed tasks kept for 7 days for weekly reports

## Development

Built with vanilla JavaScript, HTML, and CSS. No external dependencies.

**Files:**
- \`manifest.json\` - Extension configuration
- \`sidepanel.html\` - Main UI structure
- \`sidepanel.js\` - Application logic (~1200 lines)
- \`sidepanel.css\` - Styling
- \`background.js\` - Service worker for extension behavior

## License

MIT License - feel free to use and modify!

## Contributing

Contributions welcome! Please open an issue or PR.
