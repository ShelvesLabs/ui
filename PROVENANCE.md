# Provenance

`@shelveslabs/ui` is original work written from the organization's UI specifications. Where it
hands its controls to the components a host lends, it uses the client's own property names and
focus-flow values, and it names the controller's buttons as the client does; its accent follows
the client's own theme variables. Where it draws a control in the client's look, it follows the
client's own colors, sizes, motion and focus states as read on the device, and text that does not
fit behaves as the client's does: a row wraps a long label and moves a value that does not fit
under it, and a notification's heading stays on one line. Its compact density puts the client's
smaller scale in the proportions of the organization's own mockups, and its own look draws the
pieces in the library's own design, the one those mockups draw. The QR code encoder is written
from ISO/IEC 18004. The client
entry's wrappers are written from the host contract's member table and the client's own property
names as read on the device, and its notes reader from the organization's notes subset. The React
stand-in forwards React's public API, under its public names, to the React a host hands a plugin.
The kept sections' memory, the overlays' own focus and search delay, and the card layer's
arrangements and focus stop are adapted from the author's own Deck Shelves and QuickLayer code.
The reorder list and its gesture handling are adapted from the author's own Deck Shelves code, the
built-in icons are the organization's drawings after Lucide, Feather and Tabler icons, credited in
`THIRD_PARTY_NOTICES`, and the controller button marks are the organization's own drawings except
the L, R, 1 and 4 marks, which follow Tabler letters and numbers credited there too. The power icon
is the organization's own drawing of the standard power symbol.

The game entry, the achievement bar with its strip on a card and the count of players in a game
right now, was written for the package from the organization's mockups; it draws the achievements
and the count a caller passes and reads nothing from the client itself. The card layer's panel and
the flyout beside it, and the ornaments, were written for the package from the same mockups.
