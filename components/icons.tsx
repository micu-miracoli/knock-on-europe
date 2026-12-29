"use client";
import { Bell, Door, DoorOpen, LinkSimpleHorizontal, Mailbox } from "@phosphor-icons/react";
import { DOORS, type DoorKind } from "@/lib/data";
const ICON = { form: DoorOpen, mail: Mailbox, bell: Bell, knocker: Door, chain: LinkSimpleHorizontal };
export function DoorTag({ kind, long }: { kind: DoorKind; long?: boolean }) {
  const I = ICON[kind];
  return <span className="tag" style={{ color: DOORS[kind].color }}><I size={long ? 22 : 16} weight="bold" aria-hidden />{long ? `${DOORS[kind].name}: ${DOORS[kind].short.toLowerCase()}` : DOORS[kind].short}</span>;
}
