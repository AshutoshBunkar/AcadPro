import { RowsSkeleton } from "./Skeletons";
import ErrorState from "./ErrorState";

export default function QueryPanel({ query, children }) {
  if (query.isPending) return <div role="status" aria-label="Loading records"><RowsSkeleton count={1} height={62}/></div>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()}/>;
  return children;
}
