import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { invalidateProductDependencies } from '@/hooks/useProducts';
import { invalidateSaleDependencies } from '@/hooks/useSales';

describe('invalidation fan-out', () => {
  let qc: QueryClient;

  beforeEach(() => {
    qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  afterEach(() => qc.clear());

  it('refetches observed product queries and only marks unobserved ones stale', async () => {
    const activeFn = jest.fn(async () => 'list');
    const inactiveFn = jest.fn(async () => 'old search');
    const observer = new QueryObserver(qc, { queryKey: ['products', 'list'], queryFn: activeFn });
    const unsubscribe = observer.subscribe(() => {});
    await qc.fetchQuery({ queryKey: ['products', 'infinite', 'old'], queryFn: inactiveFn });
    await new Promise((resolve) => setTimeout(resolve, 0));
    activeFn.mockClear();
    inactiveFn.mockClear();

    invalidateProductDependencies(qc);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(activeFn).toHaveBeenCalledTimes(1);
    expect(inactiveFn).not.toHaveBeenCalled();
    expect(qc.getQueryState(['products', 'infinite', 'old'])?.isInvalidated).toBe(true);
    unsubscribe();
  });

  it('leaves customer and credit KPI caches alone after a cash sale', () => {
    qc.setQueryData(['customers', 'all', 'name_asc'], []);
    qc.setQueryData(['credit-kpis'], {});

    invalidateSaleDependencies(qc, false);

    expect(qc.getQueryState(['customers', 'all', 'name_asc'])?.isInvalidated).toBe(false);
    expect(qc.getQueryState(['credit-kpis'])?.isInvalidated).toBe(false);
  });

  it('invalidates customer and credit KPI caches after a credit sale', () => {
    qc.setQueryData(['customers', 'all', 'name_asc'], []);
    qc.setQueryData(['credit-kpis'], {});

    invalidateSaleDependencies(qc, true);

    expect(qc.getQueryState(['customers', 'all', 'name_asc'])?.isInvalidated).toBe(true);
    expect(qc.getQueryState(['credit-kpis'])?.isInvalidated).toBe(true);
  });
});
