# Restoring an archived player

An owner or editor can open **Player archive** for the active shared group. The search checks names and usernames among loaded records. Use **Load more** to include another page of up to 40 players. The counter shows how much of the archive has been searched.

1. Choose **Review** and check the username, archive date, Elo and remaining tags. When a name or username matches the active roster, confirm that you checked the separate records.
2. Choose **Restore player** to return that player to the roster. The group must have fewer than 200 active players. Restoring keeps the same player ID, current rating and match history. Only current group tags carry forward. Previously disconnected account links stay disconnected.
3. If the group changes, choose **Refresh group and archive** and review the latest record. If the save reply was lost, refresh first. An already active player needs no retry. When the player remains archived at the original revision, **Retry unchanged** uses the same ID and revision. No restore is submitted automatically.

To reverse a mistaken restore, remove that player from the roster again. This archives the player again, preserves the match log and disconnects any account links added since restoration. Reverting the feature commit removes the archive browser and restore action without undoing earlier roster changes.

## Evidence

The previous roster could archive a player without offering a way back.
In [Edge at 320 px](restore320.png) a duplicate name required acknowledgement.
A dropped success response was recovered by refreshing with no second POST.
A reload showed both distinct identities and retained the original player's
rating and match history. The server used synthetic local SQLite data.

The shared-write tests covered a correction during absence, tied archive
timestamps over two pages, deleted tags, disconnected accounts, replay,
viewer and cross-group denial, and simultaneous requests for the last spot.
The focused local D1 archive test also passed. No schema change is required.
