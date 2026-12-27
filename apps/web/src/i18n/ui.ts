import type {
  CustomerState,
  CashierState,
} from '@runtime-realms/episode-message-queues/story/shop-state.ts';
import type { EventCategory } from '@runtime-realms/trace/schema';
import type { AdventurerClass, Monster } from '../art/cast.ts';

/** The words of the interface, for one language. `{name}` is replaced by a value. */
export interface UiText {
  recorded: string;
  recordedOn: string;
  chooseExperiment: string;
  loading: string;
  failed: string;
  needsScript: string;
  scene: string;
  step: string;
  steps: string;
  previous: string;
  next: string;
  restart: string;
  play: string;
  pause: string;
  replayStep: string;
  code: string;
  codeNote: string;
  file: string;
  events: string;
  eventsNote: string;
  noEvents: string;
  goToEvent: string;
  details: string;
  state: string;
  observed: string;
  observedNote: string;
  observedAt: string;
  notObserved: string;
  derived: string;
  derivedNote: string;
  ready: string;
  unacknowledged: string;
  customers: string;
  customer: string;
  items: string;
  place: string;
  charges: string;
  cashiers: string;
  cashier: string;
  prefetch: string;
  status: string;
  holding: string;
  unconfirmed: string;
  redelivered: string;
  nobodyYet: string;
  ledger: string;
  ledgerNote: string;
  sourceOnGitHub: string;
  places: Record<CustomerState['place'], string>;
  statuses: Record<CashierState['status'], string>;
  roles: Record<AdventurerClass | Monster, string>;
  categories: Record<EventCategory, string>;
}
