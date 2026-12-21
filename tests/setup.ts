// Element Plus 在 jsdom 中依赖的浏览器 API 垫片
class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}

class IntersectionObserverStub {
	root = null;
	rootMargin = '';
	thresholds: number[] = [];
	observe() {}
	unobserve() {}
	disconnect() {}
	takeRecords() {
		return [];
	}
}

(globalThis as any).ResizeObserver = ResizeObserverStub;
(globalThis as any).IntersectionObserver = IntersectionObserverStub;
if (typeof window !== 'undefined') {
	(window as any).ResizeObserver = ResizeObserverStub;
	(window as any).IntersectionObserver = IntersectionObserverStub;
	window.matchMedia =
		window.matchMedia ||
		((query: string) =>
			({
				matches: false,
				media: query,
				onchange: null,
				addListener() {},
				removeListener() {},
				addEventListener() {},
				removeEventListener() {},
				dispatchEvent() {
					return false;
				},
			}) as any);
	Element.prototype.scrollTo = Element.prototype.scrollTo || (() => {});
}
