import { ShSidecarTabs } from "../navigation";
import type { ShSidecarTabsProps } from "../navigation";
import { ShAvatar } from "../people";
import type { ShConversation } from "./conversation-list";

/** Props of {@link ShConversationTabs}. */
export type ShConversationTabsProps = Omit<ShSidecarTabsProps, "tabs" | "variant"> & {
  /** The open conversations, in the reading direction. */
  conversations: ReadonlyArray<ShConversation>;
  /** X on a tab, or a click on its close mark, with the conversation's `id`. */
  onClose?: (id: string) => void;
};

/** The open conversations as the sidecar's tabs: each with its avatar and title, the count of
 *  messages not read (without the warm tone while muted) and a way to close it. */
export function ShConversationTabs(p: ShConversationTabsProps) {
  const { conversations, onClose, ...bar } = p;
  const tabs = conversations.map((c) => ({
    id: c.id,
    label: c.title,
    icon: (
      <ShAvatar
        name={c.title}
        src={c.avatar}
        presence={c.presence}
        availability={c.availability}
        size="xs"
        decorative
      />
    ),
    count: c.unread,
    unread: Boolean(c.unread) && !c.muted,
    onClose: onClose && (() => onClose(c.id)),
  }));
  return <ShSidecarTabs {...(bar as ShSidecarTabsProps)} tabs={tabs} />;
}
