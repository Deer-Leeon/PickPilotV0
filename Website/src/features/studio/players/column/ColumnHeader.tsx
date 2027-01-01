"use client";

import { SearchField } from "../search/SearchField";
import { ColumnGamesMenu } from "./ColumnGamesMenu";
import type { InPlace } from "./ColumnMenu";
import { ColumnStatMenu } from "./ColumnStatMenu";
import type { ColumnBodyModel, MenuName } from "./useColumnBody";

/** The two menus and the search, fixed above the list. */
export function ColumnHeader({ body }: { body: ColumnBodyModel }) {
  const inPlace = (name: MenuName): InPlace | undefined =>
    body.sheet ? { open: body.menu === name, controls: `${body.listId}-list`, onToggle: () => body.setMenu(body.menu === name ? null : name) } : undefined;
  return (
    <div className="flex shrink-0 flex-col gap-2 p-3">
      <div className="grid grid-cols-2 gap-2">
        <ColumnStatMenu column={body.column} inPlace={inPlace("stat")} />
        <ColumnGamesMenu column={body.column} inPlace={inPlace("games")} />
      </div>
      <SearchField keys={body} />
    </div>
  );
}
