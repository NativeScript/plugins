import { Color, encoding } from '@nativescript/core';
import { Coordinate, CoordinateBounds, GoogleMap } from '@nativescript/google-maps';
import { intoColor } from '../utils/common';
import { DataLayerBase, FeatureBase, FeatureTapEventData, GeometryBase, GeometryCoordinates, GeometryType, IGeometryStyle, normalizeGeometryStyle } from './common';

export * from './common';

let UNIQUE_STYLE_ID = 0;

function intoJsonData(json: object | string): NSData {
	const string = typeof json === 'string' ? json : JSON.stringify(json);
	return new NSString({ UTF8String: string }).dataUsingEncoding(encoding.UTF_8);
}

function gmsPathToCoordinates(path: GMSPath): Coordinate[] {
	const coordinates: Coordinate[] = [];
	if (path) {
		const count = path.count();
		for (let i = 0; i < count; i++) {
			const coordinate = path.coordinateAtIndex(i);
			coordinates.push({
				lat: coordinate.latitude,
				lng: coordinate.longitude,
			});
		}
	}
	return coordinates;
}

function nsDictionaryToObject(dictionary: NSDictionary<string, NSObject>): Record<string, any> {
	const object = {};
	if (dictionary) {
		const keys = dictionary.allKeys;
		for (let i = 0; i < keys.count; i++) {
			const key = keys.objectAtIndex(i);
			object[`${key}`] = dictionary.objectForKey(key);
		}
	}
	return object;
}

function gmsCoordinateBoundsToCoordinateBounds(bounds: GMSCoordinateBounds): CoordinateBounds {
	if (!bounds || !bounds.valid) {
		return null;
	}
	return {
		southwest: { lat: bounds.southWest.latitude, lng: bounds.southWest.longitude },
		northeast: { lat: bounds.northEast.latitude, lng: bounds.northEast.longitude },
	};
}

function gmsPathsEqual(a: GMSPath, b: GMSPath): boolean {
	if (!a || !b) {
		return false;
	}
	const count = a.count();
	if (count !== b.count()) {
		return false;
	}
	for (let i = 0; i < count; i++) {
		const coordinateA = a.coordinateAtIndex(i);
		const coordinateB = b.coordinateAtIndex(i);
		if (coordinateA.latitude !== coordinateB.latitude || coordinateA.longitude !== coordinateB.longitude) {
			return false;
		}
	}
	return true;
}

/**
 * Whether a parsed GMU geometry contains the given coordinate as a point.
 * Geometry collections (Multi geometries, GeometryCollection) are searched
 * recursively. The renderer copies the same coordinate values into the markers
 * it creates, so exact equality is safe here.
 */
function geometryMatchesCoordinate(geometry: GMUGeometry, coordinate: { latitude: number; longitude: number }): boolean {
	if (!geometry) {
		return false;
	}
	if (geometry instanceof GMUPoint) {
		return geometry.coordinate.latitude === coordinate.latitude && geometry.coordinate.longitude === coordinate.longitude;
	}
	if (geometry instanceof GMUGeometryCollection) {
		const geometries = geometry.geometries;
		for (let i = 0; i < geometries.count; i++) {
			if (geometryMatchesCoordinate(geometries.objectAtIndex(i), coordinate)) {
				return true;
			}
		}
	}
	return false;
}

/**
 * Whether a parsed GMU geometry contains the given path as a line string or as
 * the outer ring of a polygon. Geometry collections are searched recursively.
 */
function geometryMatchesPath(geometry: GMUGeometry, path: GMSPath): boolean {
	if (!geometry || !path) {
		return false;
	}
	if (geometry instanceof GMULineString) {
		return gmsPathsEqual(geometry.path, path);
	}
	if (geometry instanceof GMUPolygon) {
		return geometry.paths.count > 0 && gmsPathsEqual(geometry.paths.objectAtIndex(0), path);
	}
	if (geometry instanceof GMUGeometryCollection) {
		const geometries = geometry.geometries;
		for (let i = 0; i < geometries.count; i++) {
			if (geometryMatchesPath(geometries.objectAtIndex(i), path)) {
				return true;
			}
		}
	}
	return false;
}

/**
 * GMU parses GeoJSON Multi* geometries and KML `<MultiGeometry>` into a
 * `GMUGeometryCollection` whose `type` is always `GeometryCollection`; infer the
 * GeoJSON name from the children so `Geometry.type` matches Android.
 */
function geoJsonTypeForCollection(collection: GMUGeometryCollection): string {
	const geometries = collection.geometries;
	const count = geometries?.count ?? 0;
	if (count === 0) {
		return GeometryType.GeometryCollection;
	}
	const first = geometries.objectAtIndex(0).type;
	for (let i = 1; i < count; i++) {
		if (geometries.objectAtIndex(i).type !== first) {
			return GeometryType.GeometryCollection;
		}
	}
	switch (first) {
		case GeometryType.Point:
			return GeometryType.MultiPoint;
		case GeometryType.LineString:
			return GeometryType.MultiLineString;
		case GeometryType.Polygon:
			return GeometryType.MultiPolygon;
		default:
			return GeometryType.GeometryCollection;
	}
}

export class GeometryStyle implements IGeometryStyle {
	#strokeColor: Color;
	#fillColor: Color;

	width: number;
	scale: number;
	heading: number;
	anchor: [number, number];
	iconUrl: string | null;
	title: string | null;

	constructor(styles?: Partial<IGeometryStyle>) {
		const normalized = normalizeGeometryStyle(styles);
		if (normalized) {
			Object.assign(this, normalized);
		}
	}

	static fromNative(nativeStyle: GMUStyle): GeometryStyle {
		if (nativeStyle instanceof GMUStyle) {
			const style = new GeometryStyle();
			if (nativeStyle.hasStroke && nativeStyle.strokeColor) {
				style.strokeColor = Color.fromIosColor(nativeStyle.strokeColor);
			}
			if (nativeStyle.hasFill && nativeStyle.fillColor) {
				style.fillColor = Color.fromIosColor(nativeStyle.fillColor);
			}
			style.width = nativeStyle.width;
			style.scale = nativeStyle.scale;
			style.heading = nativeStyle.heading;
			style.anchor = [nativeStyle.anchor?.x ?? 0, nativeStyle.anchor?.y ?? 0];
			style.iconUrl = nativeStyle.iconUrl ?? null;
			style.title = nativeStyle.title ?? null;
			return style;
		}
		return null;
	}

	get strokeColor(): Color {
		return this.#strokeColor;
	}
	set strokeColor(color: Color | string) {
		this.#strokeColor = color == null ? null : intoColor(color);
	}

	get fillColor(): Color {
		return this.#fillColor;
	}
	set fillColor(color: Color | string) {
		this.#fillColor = color == null ? null : intoColor(color);
	}

	/**
	 * A `GMUStyle` built from the current property values. `GMUStyle` is
	 * immutable, so a new instance is created on each access. Delve into it
	 * for anything the shared API does not cover.
	 */
	get native(): GMUStyle {
		return new GMUStyle({
			styleID: `google-maps-utils-style-${UNIQUE_STYLE_ID++}`,
			strokeColor: this.#strokeColor?.ios ?? null,
			fillColor: this.#fillColor?.ios ?? null,
			width: this.width ?? 1,
			scale: this.scale ?? 1,
			heading: this.heading ?? 0,
			anchor: CGPointMake(this.anchor?.[0] ?? 0, this.anchor?.[1] ?? 0),
			iconUrl: this.iconUrl ?? null,
			title: this.title ?? null,
			hasFill: !!this.#fillColor,
			hasStroke: !!this.#strokeColor,
		} as any);
	}

	get ios() {
		return this.native;
	}

	get android() {
		return null;
	}
}

/**
 * Chains in front of the map's existing `GMSMapViewDelegate` while a data layer
 * is on the map. Feature taps are matched against the layer's parsed features;
 * unmatched marker taps, every overlay tap and every other delegate message are
 * forwarded to the next delegate, so the map events from `@nativescript/google-maps`
 * keep working.
 */
@ObjCClass(GMSMapViewDelegate)
@NativeClass
class GMUFeatureTapDelegate extends NSObject implements GMSMapViewDelegate {
	_owner: WeakRef<FeatureTapLayer>;
	_next: GMSMapViewDelegate;

	static initWithOwnerNext(owner: WeakRef<FeatureTapLayer>, next: GMSMapViewDelegate): GMUFeatureTapDelegate {
		const delegate = <GMUFeatureTapDelegate>GMUFeatureTapDelegate.new();
		delegate._owner = owner;
		delegate._next = next;
		return delegate;
	}

	// Calling super.respondsToSelector / super.forwardingTargetForSelector from a JS subclass
	// re-dispatches to these overrides and recurses until the stack overflows; ask the class instead.
	respondsToSelector(selector: string): boolean {
		if (GMUFeatureTapDelegate.instancesRespondToSelector(selector)) {
			return true;
		}
		return this._next?.respondsToSelector?.(selector) ?? false;
	}

	forwardingTargetForSelector(selector: string): any {
		if (this._next?.respondsToSelector?.(selector)) {
			return this._next;
		}
		return null;
	}

	mapViewDidTapMarker(mapView: GMSMapView, marker: GMSMarker): boolean {
		if (this._owner?.get?.()?._handleMarkerTap(marker)) {
			return true;
		}
		if (this._next?.respondsToSelector?.('mapView:didTapMarker:')) {
			return this._next.mapViewDidTapMarker?.(mapView, marker) ?? false;
		}
		return false;
	}

	mapViewDidTapOverlay(mapView: GMSMapView, overlay: GMSOverlay): void {
		this._owner?.get?.()?._handleOverlayTap(overlay);
		if (this._next?.respondsToSelector?.('mapView:didTapOverlay:')) {
			this._next.mapViewDidTapOverlay?.(mapView, overlay);
		}
	}
}

/**
 * `GMSMapView.delegate` is weak, and a chained node can outlive its layer (the
 * layer may be collected while still rendered, or a node may have to stay in the
 * chain as a pass-through because a foreign delegate sits above it). Every node
 * that may still be reachable from a map's delegate chain is retained here.
 */
const chainedTapDelegates = new Set<GMUFeatureTapDelegate>();

/**
 * Shared plumbing for the `featureTap` event on iOS. GMU has no tap concept of
 * its own, so while a layer is on the map a {@link GMUFeatureTapDelegate} is
 * chained in front of the map's delegate and taps are matched back to the
 * parsed features by geometry.
 */
abstract class FeatureTapLayer extends DataLayerBase<GMUGeometryRenderer> {
	#map: GMSMapView;
	#tapDelegate: GMUFeatureTapDelegate;
	#tapActive = false;

	abstract _handleMarkerTap(marker: GMSMarker): boolean;

	abstract _handleOverlayTap(overlay: GMSOverlay): boolean;

	_setMap(map: GoogleMap) {
		this.#map = map?.native ?? null;
	}

	get _tapActive(): boolean {
		return this.#tapActive;
	}

	_installTapHandler() {
		if (!this.#map || this.#tapDelegate) {
			return;
		}
		this.#tapDelegate = GMUFeatureTapDelegate.initWithOwnerNext(new WeakRef(this), this.#map.delegate);
		chainedTapDelegates.add(this.#tapDelegate);
		this.#map.delegate = this.#tapDelegate;
		this.#tapActive = true;
	}

	_uninstallTapHandler() {
		this.#tapActive = false;
		const node = this.#tapDelegate;
		if (!node) {
			return;
		}
		this.#tapDelegate = null;
		node._owner = null;

		const map = this.#map;
		if (!map) {
			chainedTapDelegates.delete(node);
			return;
		}

		if (map.delegate === node) {
			// Also drop any orphaned pass-through nodes that are now at the top.
			let next = node._next;
			chainedTapDelegates.delete(node);
			while (next instanceof GMUFeatureTapDelegate && !next._owner) {
				chainedTapDelegates.delete(next);
				next = next._next;
			}
			map.delegate = next;
			return;
		}

		let current: GMSMapViewDelegate = map.delegate;
		while (current) {
			if (current instanceof GMUFeatureTapDelegate) {
				if (current._next === node) {
					current._next = node._next;
					chainedTapDelegates.delete(node);
					return;
				}
				current = current._next;
			} else if (current instanceof GMUClusterManager) {
				if (current.mapDelegate === node) {
					current.setMapDelegate(node._next);
					chainedTapDelegates.delete(node);
					return;
				}
				current = current.mapDelegate;
			} else {
				// An unknown delegate may hold this node as its next delegate, so it
				// stays retained as an ownerless pass-through.
				return;
			}
		}
		chainedTapDelegates.delete(node);
	}
}

export class GeoJsonLayer extends FeatureTapLayer {
	#native: GMUGeometryRenderer;
	#parser: GMUGeoJSONParser;
	style: GeometryStyle;

	constructor(map: GoogleMap, geoJson: object | string, styles?: Partial<IGeometryStyle>) {
		super();
		this._setMap(map);
		if (map && geoJson) {
			this.style = new GeometryStyle(styles);

			this.#parser = new GMUGeoJSONParser({ data: intoJsonData(geoJson) });
			this.#parser.parse();

			if (styles) {
				const nativeStyle = this.style.native;
				const features = this.#parser.features;
				for (let i = 0; i < features.count; i++) {
					features.objectAtIndex(i).style = nativeStyle;
				}
			}

			this.#native = new GMUGeometryRenderer({ map: map.native, geometries: this.#parser.features as any });
		}
	}

	static fromNative(nativeGeoJsonLayer: GMUGeometryRenderer) {
		if (nativeGeoJsonLayer instanceof GMUGeometryRenderer) {
			const geoJsonLayer = new GeoJsonLayer(null, null);
			geoJsonLayer.#native = nativeGeoJsonLayer;
			return geoJsonLayer;
		}
		return null;
	}

	get native() {
		return this.#native;
	}

	get features(): GeoJsonFeature[] {
		const features: GeoJsonFeature[] = [];
		if (this.#parser) {
			const containers = this.#parser.features;
			for (let i = 0; i < containers.count; i++) {
				const feature = GeoJsonFeature.fromNative(containers.objectAtIndex(i));
				if (feature) {
					features.push(feature);
				}
			}
		}
		return features;
	}

	/** Bounding box that contains every feature in the layer, or `null` if empty. */
	get boundingBox(): CoordinateBounds {
		if (!this.#parser) {
			return null;
		}
		let union: GMSCoordinateBounds = null;
		const features = this.#parser.features;
		for (let i = 0; i < features.count; i++) {
			const box = features.objectAtIndex(i).boundingBox;
			if (box && box.valid) {
				union = union ? union.includingBounds(box) : box;
			}
		}
		return gmsCoordinateBoundsToCoordinateBounds(union);
	}

	/** Not supported on iOS — the GMU renderer is built from a fixed set of parsed features. */
	addFeature(_feature: GeoJsonFeature) {
		console.warn('[google-maps-utils] GeoJsonLayer.addFeature is not supported on iOS.');
	}

	/** Not supported on iOS — the GMU renderer is built from a fixed set of parsed features. */
	removeFeature(_feature: GeoJsonFeature) {
		console.warn('[google-maps-utils] GeoJsonLayer.removeFeature is not supported on iOS.');
	}

	addLayerToMap() {
		this.native.render();
		this._installTapHandler();
	}

	removeLayerFromMap() {
		this.native.clear();
		this._uninstallTapHandler();
	}

	_handleMarkerTap(marker: GMSMarker): boolean {
		if (!this._tapActive || !this.#parser) {
			return false;
		}
		const containers = this.#parser.features;
		for (let i = 0; i < containers.count; i++) {
			const container = containers.objectAtIndex(i);
			if (geometryMatchesCoordinate(container.geometry, marker.position)) {
				const feature = GeoJsonFeature.fromNative(container);
				if (feature) {
					this.notify(<FeatureTapEventData>{
						eventName: DataLayerBase.featureTapEvent,
						object: this,
						feature,
					});
					return true;
				}
			}
		}
		return false;
	}

	_handleOverlayTap(overlay: GMSOverlay): boolean {
		if (!this._tapActive || !this.#parser) {
			return false;
		}
		let path: GMSPath = null;
		if (overlay instanceof GMSPolyline || overlay instanceof GMSPolygon) {
			path = overlay.path;
		}
		if (!path) {
			return false;
		}
		const containers = this.#parser.features;
		for (let i = 0; i < containers.count; i++) {
			const container = containers.objectAtIndex(i);
			if (geometryMatchesPath(container.geometry, path)) {
				const feature = GeoJsonFeature.fromNative(container);
				if (feature) {
					this.notify(<FeatureTapEventData>{
						eventName: DataLayerBase.featureTapEvent,
						object: this,
						feature,
					});
					return true;
				}
			}
		}
		return false;
	}
}

export class KmlLayer extends FeatureTapLayer {
	#native: GMUGeometryRenderer;
	#parser: GMUKMLParser;

	constructor(map: GoogleMap, kml: string) {
		super();
		this._setMap(map);
		if (map && kml) {
			this.#parser = new GMUKMLParser({ data: intoJsonData(kml) });
			this.#parser.parse();

			this.#native = new GMUGeometryRenderer({ map: map.native, geometries: this.#parser.placemarks as any, styles: this.#parser.styles as any, styleMaps: this.#parser.styleMaps as any });
		}
	}

	static fromNative(nativeKmlLayer: GMUGeometryRenderer) {
		if (nativeKmlLayer instanceof GMUGeometryRenderer) {
			const kmlLayer = new KmlLayer(null, null);
			kmlLayer.#native = nativeKmlLayer;
			return kmlLayer;
		}
		return null;
	}

	get native() {
		return this.#native;
	}

	get features(): KmlFeature[] {
		const features: KmlFeature[] = [];
		if (this.#parser) {
			const placemarks = this.#parser.placemarks;
			for (let i = 0; i < placemarks.count; i++) {
				const feature = KmlFeature.fromNative(placemarks.objectAtIndex(i));
				if (feature) {
					features.push(feature);
				}
			}
		}
		return features;
	}

	hasPlacemarks(): boolean {
		return this.features.length > 0;
	}

	hasContainers(): boolean {
		// KML containers are not exposed by the iOS GMU library.
		return false;
	}

	/** Always empty on iOS — KML containers are not exposed by the GMU library. */
	get containers(): KmlContainer[] {
		return [];
	}

	/** Always empty on iOS — KML ground overlays are not exposed by the GMU library. */
	get groundOverlays(): KmlGroundOverlay[] {
		return [];
	}

	hasGroundOverlays(): boolean {
		return false;
	}

	addLayerToMap() {
		this.native.render();
		this._installTapHandler();
	}

	removeLayerFromMap() {
		this.native.clear();
		this._uninstallTapHandler();
	}

	_handleMarkerTap(marker: GMSMarker): boolean {
		if (!this._tapActive || !this.#parser) {
			return false;
		}
		const placemarks = this.#parser.placemarks;
		for (let i = 0; i < placemarks.count; i++) {
			const placemark = placemarks.objectAtIndex(i);
			if (geometryMatchesCoordinate(placemark.geometry, marker.position)) {
				const feature = KmlFeature.fromNative(placemark);
				if (feature) {
					this.notify(<FeatureTapEventData>{
						eventName: DataLayerBase.featureTapEvent,
						object: this,
						feature,
					});
					return true;
				}
			}
		}
		return false;
	}

	_handleOverlayTap(overlay: GMSOverlay): boolean {
		if (!this._tapActive || !this.#parser) {
			return false;
		}
		let path: GMSPath = null;
		if (overlay instanceof GMSPolyline || overlay instanceof GMSPolygon) {
			path = overlay.path;
		}
		if (!path) {
			return false;
		}
		const placemarks = this.#parser.placemarks;
		for (let i = 0; i < placemarks.count; i++) {
			const placemark = placemarks.objectAtIndex(i);
			if (geometryMatchesPath(placemark.geometry, path)) {
				const feature = KmlFeature.fromNative(placemark);
				if (feature) {
					this.notify(<FeatureTapEventData>{
						eventName: DataLayerBase.featureTapEvent,
						object: this,
						feature,
					});
					return true;
				}
			}
		}
		return false;
	}
}

export class GeoJsonFeature extends FeatureBase<GMUFeature> {
	#native: GMUFeature;

	static fromNative(nativeFeature: GMUFeature) {
		if (nativeFeature instanceof GMUFeature) {
			const feature = new GeoJsonFeature();
			feature.#native = nativeFeature;
			return feature;
		}
		return null;
	}

	get native() {
		return this.#native;
	}

	get id(): string | null {
		return this.native.identifier ?? null;
	}

	/** Bounding box of this feature, or `null` if it has none. */
	get boundingBox(): CoordinateBounds {
		return gmsCoordinateBoundsToCoordinateBounds(this.native.boundingBox);
	}

	get properties(): Record<string, any> {
		return nsDictionaryToObject(this.native.properties);
	}
	set properties(_: Record<string, any>) {
		console.warn('[google-maps-utils] GeoJsonFeature.properties is read-only on iOS (GMUFeature.properties cannot be modified).');
	}

	get geometry(): Geometry | null {
		return Geometry.fromNative(this.native.geometry);
	}

	get style(): GeometryStyle {
		return GeometryStyle.fromNative(this.native.style);
	}
	set style(style: GeometryStyle) {
		this.native.style = style?.native ?? null;
	}
}

export class KmlFeature extends FeatureBase<GMUPlacemark> {
	#native: GMUPlacemark;

	static fromNative(nativeFeature: GMUPlacemark) {
		if (nativeFeature instanceof GMUPlacemark) {
			const feature = new KmlFeature();
			feature.#native = nativeFeature;
			return feature;
		}
		return null;
	}

	get native() {
		return this.#native;
	}

	get id(): string | null {
		// GMUPlacemark exposes no identifier.
		return null;
	}

	/**
	 * Mirrors the `name` / `description` properties the Android KML parser
	 * exposes for a placemark.
	 */
	get properties(): Record<string, any> {
		return {
			name: this.native.title ?? null,
			description: this.native.snippet ?? null,
		};
	}
	set properties(_: Record<string, any>) {
		console.warn('[google-maps-utils] KmlFeature.properties is read-only on iOS.');
	}

	get geometry(): Geometry | null {
		return Geometry.fromNative(this.native.geometry);
	}

	/**
	 * The KML style url this placemark references, if any.
	 */
	get styleId(): string | null {
		return this.native.styleUrl ?? null;
	}

	get style(): GeometryStyle {
		return GeometryStyle.fromNative(this.native.style);
	}
}

/**
 * KML containers are not exposed by the iOS GMU library, so this type only exists to keep the
 * cross-platform API consistent — `KmlLayer.containers` is always empty on iOS.
 */
export class KmlContainer {
	get native() {
		return null;
	}
	get android() {
		return null;
	}
	get ios() {
		return null;
	}
	get properties(): Record<string, any> {
		return {};
	}
	get containers(): KmlContainer[] {
		return [];
	}
	get placemarks(): KmlFeature[] {
		return [];
	}
	hasContainers(): boolean {
		return false;
	}
	hasPlacemarks(): boolean {
		return false;
	}
}

/**
 * KML ground overlays are not exposed by the iOS GMU library, so this type only exists to keep the
 * cross-platform API consistent — `KmlLayer.groundOverlays` is always empty on iOS.
 */
export class KmlGroundOverlay {
	get native() {
		return null;
	}
	get android() {
		return null;
	}
	get ios() {
		return null;
	}
	get imageUrl(): string {
		return null;
	}
	get bounds(): CoordinateBounds {
		return null;
	}
	get properties(): Record<string, any> {
		return {};
	}
}

export class Geometry extends GeometryBase<GMUGeometry> {
	#native: GMUGeometry;

	static fromNative(nativeGeometry: GMUGeometry) {
		if (nativeGeometry) {
			const geometry = new Geometry();
			geometry.#native = nativeGeometry;
			return geometry;
		}
		return null;
	}

	get native() {
		return this.#native;
	}

	get type(): string {
		const native = this.#native;
		if (native instanceof GMUGeometryCollection) {
			return geoJsonTypeForCollection(native);
		}
		return native?.type ?? null;
	}

	get coordinates(): GeometryCoordinates {
		const native = this.#native;
		if (!native) {
			return null;
		}

		if (native instanceof GMUPoint) {
			return {
				lat: native.coordinate.latitude,
				lng: native.coordinate.longitude,
			};
		}

		if (native instanceof GMULineString) {
			return gmsPathToCoordinates(native.path);
		}

		if (native instanceof GMUPolygon) {
			const rings: Coordinate[][] = [];
			const paths = native.paths;
			for (let i = 0; i < paths.count; i++) {
				rings.push(gmsPathToCoordinates(paths.objectAtIndex(i)));
			}
			return rings;
		}

		if (native instanceof GMUGeometryCollection) {
			if (this.type === GeometryType.GeometryCollection) {
				return null;
			}
			// GMU parses Multi* geometries as a collection of their parts, so the
			// nested coordinates are the children's coordinates (mirrors Android).
			return (this.geometries?.map((geometry) => geometry.coordinates) ?? null) as GeometryCoordinates;
		}

		return null;
	}

	get geometries(): Geometry[] | null {
		if (this.#native instanceof GMUGeometryCollection) {
			const geometries: Geometry[] = [];
			const nativeGeometries = this.#native.geometries;
			for (let i = 0; i < nativeGeometries.count; i++) {
				const geometry = Geometry.fromNative(nativeGeometries.objectAtIndex(i));
				if (geometry) {
					geometries.push(geometry);
				}
			}
			return geometries;
		}
		return null;
	}
}
