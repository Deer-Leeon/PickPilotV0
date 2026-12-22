/** The club's name, with its AP rank in front when the poll ranked it. */
export function RankedName({ rank, name }: { rank?: number | null; name: string }) {
  return (
    <>
      {rank != null ? <span className="mr-1.5 tabular-nums">{rank}</span> : null}
      <span data-fit="name">{name}</span>
    </>
  );
}
