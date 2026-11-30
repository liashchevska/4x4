import type { SolvedGroup as SolvedGroupType } from "@/types";

type SolvedGroupProps = {
  group: SolvedGroupType;
};

export function SolvedGroup({ group }: SolvedGroupProps) {
  return (
    <>
      <div>
        {group.words.map((word) => (
          <span key={word.id}>{word.text}</span>
        ))}
      </div>
    </>
  );
}
