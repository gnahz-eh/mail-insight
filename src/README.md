# Source Code Structure

This document describes the organization of the Outlook Mail Insight extension source code.

## Directory Structure

```
src/
├── extension.ts                        # Main extension entry point
├── types/                              # Type definitions
│   └── index.ts                        # All TypeScript interfaces and types
├── services/                           # Business logic services
│   ├── settingsManager.ts             # Settings persistence service
│   ├── outlookService.ts              # Microsoft Graph API client
│   └── llmService.ts                  # GitHub Copilot integration
├── providers/                          # VS Code UI providers
│   ├── sidebarViewProvider.ts         # Main sidebar webview
│   ├── settingsViewProvider.ts        # Settings configuration panel
│   └── launchOptionsViewProvider.ts   # Launch options dialog
├── orchestrators/                      # Workflow orchestration
│   └── emailInsightsOrchestrator.ts   # Main analysis workflow
├── templates/                          # Prompt and template generators
│   └── promptTemplates.ts             # AI prompt construction
└── prompts/                            # Static prompt files
    └── feat-init.md                    # Feature initialization prompt
```

## Module Responsibilities

### Extension Entry Point

**extension.ts**
- Extension activation and deactivation
- Command registration
- Service initialization
- View provider registration

### Type Definitions

**types/index.ts**
- All TypeScript interfaces
- Enums and type aliases
- Ensures type safety across the application

### Services Layer

**services/settingsManager.ts**
- Manages user settings and preferences
- Handles persistent storage via VS Code global state
- Provides CRUD operations for priority hints
- Singleton pattern for global access

**services/outlookService.ts**
- Microsoft Graph API integration
- Email retrieval with pagination
- User profile and organizational data fetching
- Mail folder listing
- Custom authentication provider

**services/llmService.ts**
- GitHub Copilot language model integration
- Sends analysis and insights prompts
- Handles streaming responses
- Parses JSON responses
- Provides model availability checking

### Providers Layer

**providers/sidebarViewProvider.ts**
- Implements `WebviewViewProvider` for sidebar
- Displays welcome message and email list
- Groups emails by priority
- Handles email click events
- Shows progress updates

**providers/settingsViewProvider.ts**
- Creates webview panel for settings
- Manages settings form UI
- Handles priority hints (add/remove/edit)
- Persists user preferences

**providers/launchOptionsViewProvider.ts**
- Creates webview panel for launch options
- Time range selection UI
- Folder selection dropdown
- Email count configuration
- Triggers analysis via callback

### Orchestrators Layer

**orchestrators/emailInsightsOrchestrator.ts**
- Coordinates the 8-step analysis process
- Manages progress reporting
- Handles cancellation tokens
- Orchestrates service calls
- Provides error handling and fallbacks

### Templates Layer

**templates/promptTemplates.ts**
- Constructs email analysis prompts
- Builds insights summary prompts
- Includes user preferences and context
- Formats email content for AI
- Strips HTML from email bodies

## Data Flow

```
User Input (Extension Commands)
    ↓
extension.ts (Command Handlers)
    ↓
UI Providers (Settings/Launch)
    ↓
EmailInsightsOrchestrator
    ↓
┌─────────────┬──────────────┬───────────────┬──────────────┐
│ Settings    │ Outlook      │ LLM           │ Prompt       │
│ Manager     │ Service      │ Service       │ Templates    │
└─────────────┴──────────────┴───────────────┴──────────────┘
    ↓
UI Providers (Sidebar/Results Display)
    ↓
User Output (Email List, Insights Document)
```

## Import Conventions

- All imports use relative paths from the current file
- Services import from `../types` or `./otherService`
- Providers import from `../services` and `../types`
- Orchestrators import from `../services`, `../providers`, `../templates`, and `../types`
- The main `extension.ts` imports from subdirectories

## Adding New Features

### New Service
1. Create file in `services/` directory
2. Import types from `../types`
3. Export service class
4. Register in `extension.ts`

### New Provider
1. Create file in `providers/` directory
2. Implement appropriate VS Code provider interface
3. Import services from `../services`
4. Register in `extension.ts`

### New Type
1. Add to `types/index.ts`
2. Export the interface/type/enum
3. Import where needed using `import { Type } from '../types'`

### New Template
1. Create file in `templates/` directory
2. Import types from `../types`
3. Export template generation functions

## Testing

Each module should be testable independently:
- **Services**: Test with mock VS Code API
- **Providers**: Test webview content generation
- **Orchestrators**: Test workflow with mock services
- **Templates**: Test prompt generation with sample data

## Best Practices

1. **Single Responsibility**: Each file has one clear purpose
2. **Dependency Injection**: Pass dependencies through constructors
3. **Type Safety**: Use TypeScript interfaces for all data structures
4. **Error Handling**: Handle errors at service boundaries
5. **Async/Await**: Use async/await for all async operations
6. **Documentation**: Add JSDoc comments to public methods

## Future Structure Enhancements

As the project grows, consider:
- `utils/` - Shared utility functions
- `constants/` - Application constants
- `models/` - Data models separate from types
- `middleware/` - Request/response middleware
- `validators/` - Input validation functions
- `tests/` - Unit and integration tests
