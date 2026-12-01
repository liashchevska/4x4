import type { SolvedGroup as SolvedGroupType } from "@/types";
import { SolvedGroup } from "./SolvedGroup";

type SolvedGroupsProps = {
  groups: SolvedGroupType[];
};
export function SolvedGroups({ groups }: SolvedGroupsProps) {
  return (
    <>
      <div>
        {groups.map((group) => (
          <SolvedGroup key={group.title} group={group} />
        ))}
      </div>
    </>
  );
}
