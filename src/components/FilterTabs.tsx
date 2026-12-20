export type FilterTab = { id: string; label: string };

type Props = {
  items: FilterTab[];
  active: string;
  onChange: (id: string) => void;
  ariaLabel: string;
};

/** Tekstlabels naast elkaar; actief is wit met een stip eronder. */
export function FilterTabs({ items, active, onChange, ariaLabel }: Props) {
  return (
    <div class="filter-tabs" role="group" aria-label={ariaLabel}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          class={`filter-tab t-label t-label-strong ${item.id === active ? 'is-active' : ''}`}
          aria-pressed={item.id === active}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
