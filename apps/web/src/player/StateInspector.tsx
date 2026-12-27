import {
  isUnacknowledged,
  type ShopState,
} from '@runtime-realms/episode-message-queues/story/shop-state.ts';
import { fillIn } from '@runtime-realms/episode-message-queues/story/facts.ts';
import type { UiText } from '../i18n/ui.ts';
import { roleOf } from '../art/cast.ts';

const READY = new Set(['line', 'interrupted']);

/** Everything the scene shows, as text, with measurements kept apart from inferences. */
export function StateInspector({ state, ui }: { state: ShopState; ui: UiText }) {
  const { sample, customers, cashiers, ledger } = state;
  const named = (id: string) => {
    const role = roleOf(id);
    return (
      <>
        <code>{id}</code> {role && ui.roles[role]}
      </>
    );
  };

  return (
    <section className="panel state" aria-labelledby="state-heading">
      <h3 id="state-heading">{ui.state}</h3>
      <div
        className="scroll"
        tabIndex={0}
        role="region"
        aria-label={`${ui.observed}, ${ui.derived}`}
      >
        <div className="observed" data-testid="observed">
          <h4>{ui.observed}</h4>
          <p className="note">{ui.observedNote}</p>
          <Counts ready={sample?.ready} unacknowledged={sample?.unacknowledged} ui={ui} />
          <p className="note">
            {sample ? fillIn(ui.observedAt, { time: sample.atMs.toFixed(1) }) : ui.notObserved}
          </p>
          {ledger && (
            <>
              <h5>{ui.ledger}</h5>
              <p className="note">{ui.ledgerNote}</p>
              <p data-testid="ledger">
                {Object.entries(ledger)
                  .map(([id, count]) => `${id}: ${count}`)
                  .join(', ')}
              </p>
            </>
          )}
        </div>
        <div data-testid="derived">
          <h4>{ui.derived}</h4>
          <p className="note">{ui.derivedNote}</p>
          <Counts
            ready={customers.filter(({ place }) => READY.has(place)).length}
            unacknowledged={customers.filter(isUnacknowledged).length}
            ui={ui}
          />
          <table>
            <caption>{ui.cashiers}</caption>
            <thead>
              <tr>
                <th scope="col">{ui.cashier}</th>
                <th scope="col">{ui.status}</th>
                <th scope="col">{ui.holding}</th>
                <th scope="col">{ui.prefetch}</th>
              </tr>
            </thead>
            <tbody>
              {cashiers.map(({ id, status, prefetch }) => (
                <tr key={id}>
                  <th scope="row">{named(id)}</th>
                  <td>{ui.statuses[status]}</td>
                  <td>
                    {customers.filter((c) => c.cashierId === id && isUnacknowledged(c)).length}
                  </td>
                  <td>{prefetch}</td>
                </tr>
              ))}
              {cashiers.length === 0 && <EmptyRow columns={4} text={ui.nobodyYet} />}
            </tbody>
          </table>
          <table>
            <caption>{ui.customers}</caption>
            <thead>
              <tr>
                <th scope="col">{ui.customer}</th>
                <th scope="col">{ui.items}</th>
                <th scope="col">{ui.place}</th>
                <th scope="col">{ui.charges}</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id} data-place={customer.place}>
                  <th scope="row">{named(customer.id)}</th>
                  <td>{customer.items}</td>
                  <td>
                    {[
                      ui.places[customer.place],
                      customer.cashierId,
                      !customer.confirmed && ui.unconfirmed,
                      customer.redelivered && ui.redelivered,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </td>
                  <td>{customer.charges}</td>
                </tr>
              ))}
              {customers.length === 0 && <EmptyRow columns={4} text={ui.nobodyYet} />}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function Counts({
  ready,
  unacknowledged,
  ui,
}: {
  ready: number | undefined;
  unacknowledged: number | undefined;
  ui: UiText;
}) {
  return (
    <dl className="counts">
      <div>
        <dt>{ui.ready}</dt>
        <dd>{ready ?? '–'}</dd>
      </div>
      <div>
        <dt>{ui.unacknowledged}</dt>
        <dd>{unacknowledged ?? '–'}</dd>
      </div>
    </dl>
  );
}

function EmptyRow({ columns, text }: { columns: number; text: string }) {
  return (
    <tr>
      <td colSpan={columns}>{text}</td>
    </tr>
  );
}
