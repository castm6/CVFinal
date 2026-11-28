# Delete confirmation (good example, [Design])
- **Title:** Delete "Quiz 3, period 2"?
- **Text:** This result is only stored in this browser. You can't undo this.
- **Buttons:** Cancel, Delete (destructive style)

Avoid: title "Are you sure?" with buttons "Yes" and "OK".

Why: the title names the item, the text states an irreversible loss, and the button is a specific verb. This project has no undo, so a confirmation is justified. If undo is added, reconsider the alert.
Basis: HIG alerts page. A single delete is something the person chose, and the HIG reserves destructive styling for actions not deliberately chosen. In this app a trash icon can be tapped by mistake, so using it here is our judgment call: test it.
