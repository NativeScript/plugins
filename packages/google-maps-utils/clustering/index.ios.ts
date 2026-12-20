import { GoogleMap, MarkerOptions } from '@nativescript/google-maps';
import { intoNativeMarkerOptions } from '@nativescript/google-maps/utils';
import { ClusterItemTapEventData, ClusterManagerBase, ClusterManagerOptions, ClusterTapEventData, IClusterManager } from './common';

export * from './common';

export function intoNativeClusterManager(map: GoogleMap, options?: ClusterManagerOptions) {
	const algorithm = options?.algorithm === 'grid' ? GMUGridBasedClusterAlgorithm.alloc().init() : GMUNonHierarchicalDistanceBasedAlgorithm.alloc().init();
	const renderer = new ClusterRenderer(map, null);

	const nativeRenderer = renderer.native as GMUDefaultClusterRenderer;
	if (typeof options?.minClusterSize === 'number') {
		nativeRenderer.minimumClusterSize = options.minClusterSize;
	}
	if (typeof options?.animate === 'boolean') {
		nativeRenderer.animatesClusters = options.animate;
	}
	if (typeof options?.animationDuration === 'number') {
		// GMU uses seconds; the shared API takes milliseconds.
		nativeRenderer.animationDuration = options.animationDuration / 1000;
	}

	// Tap-event delegate wiring happens in ClusterManager.fromNative.
	return GMUForwardingClusterManager.alloc().initWithMapAlgorithmRenderer(map.native, algorithm, renderer.native);
}

/**
 * GMUClusterManager only forwards the GMSMapViewDelegate methods it implements itself, so
 * mapViewSnapshotReady:, mapView:didTapMyLocation: and didTapMyLocationButtonForMapView: would
 * never reach the previous map delegate. This forwards every other selector to `mapDelegate`.
 *
 * The NativeScript runtime probes `respondsToSelector:` with `__NativeScript__<name>` selectors
 * when a native property (such as `mapDelegate`) is read on a JS subclass instance, so those
 * probes must be answered from the class alone or reading `this.mapDelegate` here recurses.
 * Likewise super.respondsToSelector re-dispatches to this override, so the class is asked instead.
 */
@NativeClass
class GMUForwardingClusterManager extends GMUClusterManager {
	respondsToSelector(selector: string): boolean {
		if (GMUForwardingClusterManager.instancesRespondToSelector(selector)) {
			return true;
		}
		if (selector.startsWith('__NativeScript__')) {
			return false;
		}
		return this.mapDelegate?.respondsToSelector?.(selector) ?? false;
	}

	forwardingTargetForSelector(selector: string): any {
		if (selector.startsWith('__NativeScript__')) {
			return null;
		}
		const next = this.mapDelegate;
		return next?.respondsToSelector?.(selector) ? next : null;
	}
}

/**
 * Bridges GMUClusterManager cluster/item taps to the `ClusterManager`'s `clusterTap` /
 * `clusterItemTap` events.
 */
@NativeClass
@ObjCClass(GMUClusterManagerDelegate)
class GMUClusterManagerDelegateImpl extends NSObject implements GMUClusterManagerDelegate {
	private _owner: WeakRef<ClusterManager>;

	static initWithOwner(owner: WeakRef<ClusterManager>): GMUClusterManagerDelegateImpl {
		const delegate = <GMUClusterManagerDelegateImpl>GMUClusterManagerDelegateImpl.new();
		delegate._owner = owner;
		return delegate;
	}

	clusterManagerDidTapCluster(clusterManager: GMUClusterManager, cluster: GMUCluster): boolean {
		this._owner?.get?.()?._notifyCluster(cluster);
		// Returning false lets GMU forward the tap to the previous map delegate (markerTap).
		return false;
	}

	clusterManagerDidTapClusterItem(clusterManager: GMUClusterManager, clusterItem: GMUClusterItem): boolean {
		this._owner?.get?.()?._notifyItem(clusterItem);
		return false;
	}
}

export class ClusterItem {
	#native: GMSMarker;

	constructor(public options: MarkerOptions) {
		this.#native = intoNativeMarkerOptions(options);
	}

	get native() {
		return this.#native;
	}

	get android() {
		return null;
	}

	get ios() {
		return this.native;
	}
}

export class ClusterRenderer {
	#native: GMUClusterRenderer;

	constructor(map: GoogleMap, clusterManager: ClusterManager) {
		const iconGenerator = GMUDefaultClusterIconGenerator.alloc().init();
		this.#native = GMUDefaultClusterRenderer.alloc().initWithMapViewClusterIconGenerator(map.native, iconGenerator);
	}

	get native() {
		return this.#native;
	}

	get android() {
		return null;
	}

	get ios() {
		return this.native;
	}
}

// GMSMapView.delegate and GMUClusterManager.delegate/mapDelegate are all weak, so nothing native
// retains a ClusterManager installed as the map delegate. Pin it to the map's lifetime: if it were
// collected the map would lose its delegate, including the google-maps one chained behind it.
const clusterManagersByMap = new WeakMap<GoogleMap, Set<ClusterManager>>();

export class ClusterManager extends ClusterManagerBase implements IClusterManager<ClusterItem> {
	#native: GMUClusterManager;
	#delegate: GMUClusterManagerDelegateImpl;
	// GMU hands tapped items back as the native GMSMarker; keep a registry to resolve the wrapper.
	#items = new Map<GMSMarker, ClusterItem>();

	static fromNative(nativeClusterManager: GMUClusterManager, map?: GoogleMap) {
		if (nativeClusterManager instanceof GMUClusterManager) {
			const clusterManager = new ClusterManager();
			clusterManager.#native = nativeClusterManager;
			if (map?.native) {
				// GMUClusterManager is itself a GMSMapViewDelegate: install it in front of the current
				// delegate so it can intercept cluster/item marker taps and forward everything else to the
				// previous delegate. (Re-clustering on camera change is KVO-driven and needs no delegate.)
				clusterManager.#delegate = GMUClusterManagerDelegateImpl.initWithOwner(new WeakRef(clusterManager));
				nativeClusterManager.setDelegateMapDelegate(clusterManager.#delegate, map.native.delegate);
				// setDelegate:mapDelegate: assigns the map delegate before storing mapDelegate; reassign so the
				// map re-queries which (forwarded) selectors the manager responds to.
				map.native.delegate = null;
				map.native.delegate = nativeClusterManager;

				let managers = clusterManagersByMap.get(map);
				if (!managers) {
					managers = new Set();
					clusterManagersByMap.set(map, managers);
				}
				managers.add(clusterManager);
			}
			return clusterManager;
		}
		return null;
	}

	_notifyCluster(cluster: GMUCluster) {
		const items: ClusterItem[] = [];
		const nativeItems = cluster.items;
		for (let i = 0; i < nativeItems.count; i++) {
			const wrapper = this.#items.get(nativeItems.objectAtIndex(i) as unknown as GMSMarker);
			if (wrapper) {
				items.push(wrapper);
			}
		}
		this.notify(<ClusterTapEventData<ClusterItem>>{
			eventName: ClusterManagerBase.clusterTapEvent,
			object: this,
			position: { lat: cluster.position.latitude, lng: cluster.position.longitude },
			size: cluster.count,
			items,
		});
	}

	_notifyItem(item: GMUClusterItem) {
		this.notify(<ClusterItemTapEventData<ClusterItem>>{
			eventName: ClusterManagerBase.clusterItemTapEvent,
			object: this,
			item: this.#items.get(item as unknown as GMSMarker) ?? null,
		});
	}

	get native() {
		return this.#native;
	}

	get android() {
		return null;
	}

	get ios() {
		return this.#native;
	}

	setRenderer(renderer: ClusterRenderer) {
		// Not supported on iOS: GMUClusterManager takes its renderer at init time.
	}

	addItem(clusterItem: ClusterItem) {
		this.#items.set(clusterItem.native, clusterItem);
		this.native.addItem(clusterItem.native);
	}

	addItems(clusterItems: ClusterItem[]) {
		clusterItems.forEach((item) => this.#items.set(item.native, item));
		this.native.addItems(clusterItems.map((item) => item.native));
	}

	removeItem(clusterItem: ClusterItem) {
		this.#items.delete(clusterItem.native);
		this.native.removeItem(clusterItem.native);
	}

	removeItems(clusterItems: ClusterItem[]) {
		clusterItems.forEach((item) => {
			this.#items.delete(item.native);
			this.native.removeItem(item.native);
		});
	}

	clearItems() {
		this.#items.clear();
		this.native.clearItems();
	}

	cluster() {
		this.native.cluster();
	}
}
