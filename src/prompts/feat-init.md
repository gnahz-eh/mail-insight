Checking my current repo, I am writing a VS Code extension. This extension will help user to do a mail insights generation based on their outlook emails by leveraging LLM model. The main features and processes of this extension are as below:

1. In the activity bar, add a new icon for "Mail Insights".
2. When the user clicks on the "Mail Insights" icon, open a new view in the sidebar.
  - The new view should display a welcome message: "Welcome to Mail Insights!".
  - And there should be a setting section/icon in the primary side bar top right where users can configure their email preferences. You could follow the style of extension "Cline". In this setting section:
    - User could configure their access token to their outlook account.
    - User could set the "What is important to you" in a free-text style. This will be used as system prompt when send request to LLM model.
    - User could also set "What is important to you" in a list style. User could add/remove/reorder the hints & priorities. Each hint/priority has a name and priority level (from min(1) - max(5)).
    - User could set "What is not important to you" in a list stype. User could add/remove/reorder the hints & priorities. Each hint/priority has a name and priority level (from min(1) - max(5)). Max means less important.
    - All these settings should be saved and persisted across sessions.
    - All these settings will be used to construct the system prompt when sending requests to the LLM model.
3. After user configure their settings in the primary side bar. There should be a new icon in the top right of primary side bar (same as the settings icon) which is a rocket icon. When user click on the rocket icon, it will show a new view that letting user to configure the email insights generation options:
  - User could select the time range for email insights (e.g., last 7 days, last 30 days, custom range).
  - User could select the folder of their mailbox to analyze (e.g., Inbox, Sent Items, Custom Folder).
  - User could set the maxium number of emails to analyze (e.g., 50, 100, 200).
  - In the below of these options, there should be a "Launch" button. When user click on the "Launch" button, it will start the email insights generation process based on the configured options and user settings.
4. The process of email insights generation should be as below:
  - Step 1: Get user profile
    - This step will get user personal profile of outlook, such as their email address, display name and alias, etc. These information will be needed to make advanced email analysis in below steps.
    - Get user personal profile, user's manager's profile, user's peers under the same manager and user's direct reports if the user is a manager.
  - Step 2: List mail folders
    - List all of the user's mail folders which had been configured by user, preserve the folders' Full names and Ids.
  - Step 3: Retrieve emails
    - This step will retrieve all user's emails by applying the configured options (time range, folder, max number of emails), and analyze them by below steps. When retrieve emails, check if there is a field like nextLink which indicates there are more emails. Keep calling the tool with the new nextLink until no more emails are returned or the number of the emails has been reached the max number configured by user.
    - The retrieved emails should preserve the email's subject, sender, recipients, received time and body content.
    - The retrieved emails should be shown in the sidebar as a list style, with its title, sender and received time.
  - Step 4: Advanced Email Analysis prompt construction
    - Based on the user settings configured in the setting section, construct the system prompt for LLM model to analyze the emails. The system prompt should include:
      - The free-text "What is important to you" content.
      - The list-style "What is important to you" hints & priorities, sorted by priority level from high to low.
      - The list-style "What is not important to you" hints & priorities, sorted by priority level from low to high.
      - The user personal profile information fetched in Step 1.
      - The mails content fetched in Step 3.
      - And the instruction to analyze the emails and generate insights based on the above information. This instruction should be a static prompt defined in the code.
  - Step 5: Call LLM model
    - Send the constructed prompt to the LLM model to generate email analysis.
    - After getting the response from LLM, the mail list shown in the sidebar should be regoriganized based on the analysis results, grouped by different priorities. When user click on each email in the mail list, the detailed analysis result of that email should be shown in a new editor pane.
  - Step 6: Consturct the prompt of insights view 
    - After getting the response from LLM model, we should construct the insights view to display the insights in a user-friendly way. This will be aontheer static prompt defined in the code. Consturct the final prompt with the responses of Step 5.
  - Step 7: Call LLM model again
    - Send the constructed prompt of insights view to the LLM model to get the final insights content.
  - Step 8: Display insights
    - Display the final insights content in a new editor pane.

Help me generate the code for this extension following the above requirements carefully. 
- Try to cover all the features and processes mentioned. 
- Try to debreak the code into multiple files if needed.
- Try to resolve issues like async calls, error handling, and UI responsiveness.
- Use best practices for VS Code extension development.
- Try to fix the code if there are any mistakes.