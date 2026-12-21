import { CircleOptions, Coordinate, CoordinateBounds, Glyph, GroundOverlayOptions, MarkerOptions, PinConfig, PolygonOptions, PolylineOptions, StyleSpan, TileOverlayOptions } from '../';
import { Color, ImageSource, Utils } from '@nativescript/core';
import { intoNativeColor } from './common';
import { CollisionBehavior, JointType } from '../common';

export function hueFromColor(color: Color | number) {
	const colors = Array.create('float', 3);
	if (typeof color === 'number') {
		android.graphics.Color.colorToHSV(color, colors);
	} else {
		android.graphics.Color.colorToHSV(color.android, colors);
	}

	return colors[0];
}

export function toJointType(type: number): JointType {
	switch (type) {
		case com.google.android.gms.maps.model.JointType.ROUND:
			return JointType.Round;
		case com.google.android.gms.maps.model.JointType.BEVEL:
			return JointType.Bevel;
		default:
			return JointType.Default;
	}
}

export function intoNativeJointType(type: JointType): number {
	switch (type) {
		case JointType.Round:
			return com.google.android.gms.maps.model.JointType.ROUND;
		case JointType.Bevel:
			return com.google.android.gms.maps.model.JointType.BEVEL;
		default:
			return com.google.android.gms.maps.model.JointType.DEFAULT;
	}
}

function intoBitmapDescriptor(icon: any): com.google.android.gms.maps.model.BitmapDescriptor {
	if (icon instanceof android.graphics.Bitmap) {
		return com.google.android.gms.maps.model.BitmapDescriptorFactory.fromBitmap(icon);
	} else if (icon instanceof ImageSource) {
		return com.google.android.gms.maps.model.BitmapDescriptorFactory.fromBitmap(icon.android);
	}
	return null;
}

export function intoNativeCollisionBehavior(behavior: CollisionBehavior): number {
	const CollisionBehaviors = com.google.android.gms.maps.model.AdvancedMarkerOptions.CollisionBehavior;
	switch (behavior) {
		case CollisionBehavior.OptionalAndHidesLowerPriority:
			return CollisionBehaviors.OPTIONAL_AND_HIDES_LOWER_PRIORITY;
		case CollisionBehavior.RequiredAndHidesOptional:
			return CollisionBehaviors.REQUIRED_AND_HIDES_OPTIONAL;
		default:
			return CollisionBehaviors.REQUIRED;
	}
}

export function fromNativeCollisionBehavior(behavior: number): CollisionBehavior {
	const CollisionBehaviors = com.google.android.gms.maps.model.AdvancedMarkerOptions.CollisionBehavior;
	switch (behavior) {
		case CollisionBehaviors.OPTIONAL_AND_HIDES_LOWER_PRIORITY:
			return CollisionBehavior.OptionalAndHidesLowerPriority;
		case CollisionBehaviors.REQUIRED_AND_HIDES_OPTIONAL:
			return CollisionBehavior.RequiredAndHidesOptional;
		default:
			return CollisionBehavior.Required;
	}
}

export function intoNativeGlyph(glyph: Glyph): com.google.android.gms.maps.model.PinConfig.Glyph {
	const Glyph = com.google.android.gms.maps.model.PinConfig.Glyph;
	if (glyph?.icon) {
		const descriptor = intoBitmapDescriptor(glyph.icon);
		if (descriptor) {
			return new Glyph(descriptor);
		}
	}
	if (typeof glyph?.text === 'string') {
		if (glyph.textColor != null) {
			return new Glyph(glyph.text, intoNativeColor(glyph.textColor) as number);
		}
		return new Glyph(glyph.text);
	}
	if (glyph?.glyphColor != null) {
		return new Glyph(intoNativeColor(glyph.glyphColor) as number);
	}
	return null;
}

export function intoNativePinConfig(config: PinConfig): com.google.android.gms.maps.model.PinConfig {
	const builder = com.google.android.gms.maps.model.PinConfig.builder();
	if (config?.backgroundColor != null) {
		builder.setBackgroundColor(intoNativeColor(config.backgroundColor) as number);
	}
	if (config?.borderColor != null) {
		builder.setBorderColor(intoNativeColor(config.borderColor) as number);
	}
	if (config?.glyph) {
		const glyph = intoNativeGlyph(config.glyph);
		if (glyph) {
			builder.setGlyph(glyph);
		}
	}
	return builder.build();
}

export function intoNativeMarkerOptions(options: MarkerOptions) {
	const isAdvanced = !!(options?.pinConfig || options?.collisionBehavior);
	const opts = isAdvanced ? new com.google.android.gms.maps.model.AdvancedMarkerOptions() : new com.google.android.gms.maps.model.MarkerOptions();
	if (typeof options?.draggable === 'boolean') {
		opts.draggable(options.draggable);
	}

	if (typeof options?.anchorU === 'number' || typeof options?.anchorV === 'number') {
		const anchorU = options?.anchorU ?? opts.getAnchorU();
		const anchorV = options?.anchorV ?? opts?.getAnchorV();
		opts.anchor(anchorU, anchorV);
	}

	if (options?.position) {
		opts.position(new com.google.android.gms.maps.model.LatLng(options.position.lat, options.position.lng));
	}

	if (options?.title) {
		opts.title(options.title);
	}

	if (options?.snippet) {
		opts.snippet(options.snippet);
	}

	if (options?.icon) {
		if (options?.icon instanceof android.graphics.Bitmap) {
			const desc = com.google.android.gms.maps.model.BitmapDescriptorFactory.fromBitmap(options.icon);
			opts.icon(desc);
		} else if (options?.icon instanceof ImageSource) {
			const desc = com.google.android.gms.maps.model.BitmapDescriptorFactory.fromBitmap(options.icon.android);
			opts.icon(desc);
		}
	}

	const color = intoNativeColor(options.color);

	if (color !== null) {
		opts.icon(com.google.android.gms.maps.model.BitmapDescriptorFactory.defaultMarker(hueFromColor(color)));
	}

	if (typeof options?.opacity === 'number') {
		opts.alpha(options.opacity);
	}

	if (typeof options?.rotation === 'number') {
		opts.rotation(options.rotation);
	}

	if (typeof options?.visible === 'boolean') {
		opts.visible(options.visible);
	}

	if (typeof options?.flat === 'boolean') {
		opts.flat(options.flat);
	}

	if (typeof options?.zIndex === 'number') {
		opts.zIndex(options.zIndex);
	}

	if (isAdvanced) {
		const advancedOpts = opts as com.google.android.gms.maps.model.AdvancedMarkerOptions;
		if (options.collisionBehavior) {
			advancedOpts.collisionBehavior(intoNativeCollisionBehavior(options.collisionBehavior));
		}
		// The styled pin becomes the marker icon; applied last so it wins over `color`/`icon`.
		if (options.pinConfig) {
			advancedOpts.icon(com.google.android.gms.maps.model.BitmapDescriptorFactory.fromPinConfig(intoNativePinConfig(options.pinConfig)));
		}
	}
	return opts;
}

export function intoNativeCircleOptions(options: CircleOptions) {
	const opts = new com.google.android.gms.maps.model.CircleOptions();

	if (typeof options?.radius === 'number') {
		opts.radius(options.radius);
	}

	const strokeColor = intoNativeColor(options?.strokeColor);

	if (strokeColor !== null) {
		opts.strokeColor(strokeColor);
	}

	const fillColor = intoNativeColor(options?.fillColor);

	if (fillColor !== null) {
		opts.fillColor(fillColor);
	}

	if (typeof options?.tappable === 'boolean') {
		opts.clickable(options.tappable);
	}

	if (typeof options?.strokeWidth === 'number') {
		opts.strokeWidth(Utils.layout.toDevicePixels(options.strokeWidth));
	}

	if (options?.center) {
		opts.center(new com.google.android.gms.maps.model.LatLng(options.center.lat, options.center.lng));
	}

	if (Array.isArray(options.strokePattern)) {
		const list = new java.util.ArrayList(options.strokePattern.length);
		for (const item of options.strokePattern) {
			list.add(item.native);
		}
		opts.strokePattern(list);
	}

	if (typeof options?.zIndex === 'number') {
		opts.zIndex(options.zIndex);
	}
	return opts;
}

export function intoNativePolygonOptions(options: PolygonOptions) {
	const opts = new com.google.android.gms.maps.model.PolygonOptions();

	if (Array.isArray(options?.points)) {
		for (const point of options.points) {
			opts.add(new com.google.android.gms.maps.model.LatLng(point.lat, point.lng));
		}
	}

	if (Array.isArray(options?.holes)) {
		for (const hole of options.holes) {
			if (Array.isArray(hole) && hole.length) {
				const nativeHole = new java.util.ArrayList<com.google.android.gms.maps.model.LatLng>(hole.length);
				for (const coordinate of hole) {
					nativeHole.add(new com.google.android.gms.maps.model.LatLng(coordinate.lat, coordinate.lng));
				}
				opts.addHole(nativeHole);
			}
		}
	}

	if (typeof options?.tappable === 'boolean') {
		opts.clickable(options.tappable);
	}

	const strokeColor = intoNativeColor(options?.strokeColor);

	if (strokeColor !== null) {
		opts.strokeColor(strokeColor);
	}

	const fillColor = intoNativeColor(options?.fillColor);

	if (fillColor !== null) {
		opts.fillColor(fillColor);
	}

	if (typeof options?.strokeWidth === 'number') {
		opts.strokeWidth(Utils.layout.toDevicePixels(options.strokeWidth));
	}

	if (typeof options?.geodesic === 'boolean') {
		opts.geodesic(options.geodesic);
	}

	if (options?.strokeJointType) {
		opts.strokeJointType(intoNativeJointType(options.strokeJointType));
	}

	if (Array.isArray(options.strokePattern)) {
		const list = new java.util.ArrayList(options.strokePattern.length);
		for (const item of options.strokePattern) {
			list.add(item.native);
		}
		opts.strokePattern(list);
	}

	if (typeof options?.zIndex === 'number') {
		opts.zIndex(options.zIndex);
	}
	return opts;
}

export function intoNativeStyleSpan(span: StyleSpan): com.google.android.gms.maps.model.StyleSpan {
	const StyleSpan = com.google.android.gms.maps.model.StyleSpan;
	const from = intoNativeColor(span?.gradient?.from) as number;
	const to = intoNativeColor(span?.gradient?.to) as number;
	if (from != null && to != null) {
		const stroke = com.google.android.gms.maps.model.StrokeStyle.gradientBuilder(from, to).build();
		return typeof span.segments === 'number' ? new StyleSpan(stroke, span.segments) : new StyleSpan(stroke);
	}
	const color = intoNativeColor(span?.color);
	if (color === null) {
		return null;
	}
	return typeof span?.segments === 'number' ? new StyleSpan(color as number, span.segments) : new StyleSpan(color as number);
}

export function intoNativeStyleSpans(spans: StyleSpan[]): java.util.List<com.google.android.gms.maps.model.StyleSpan> {
	const list = new java.util.ArrayList<com.google.android.gms.maps.model.StyleSpan>();
	spans.forEach((span) => {
		const nativeSpan = intoNativeStyleSpan(span);
		if (nativeSpan) {
			list.add(nativeSpan);
		}
	});
	return list;
}

export function intoNativePolylineOptions(options: PolylineOptions) {
	const opts = new com.google.android.gms.maps.model.PolylineOptions();

	if (typeof options?.width === 'number') {
		opts.width(Utils.layout.toDevicePixels(options.width));
	}

	if (Array.isArray(options?.points)) {
		for (const point of options.points) {
			opts.add(new com.google.android.gms.maps.model.LatLng(point.lat, point.lng));
		}
	}

	if (typeof options?.tappable === 'boolean') {
		opts.clickable(options.tappable);
	}

	const color = intoNativeColor(options?.color);

	if (color !== null) {
		opts.color(color);
	}

	if (typeof options?.geodesic === 'boolean') {
		opts.geodesic(options.geodesic);
	}

	if (options?.jointType) {
		opts.jointType(intoNativeJointType(options.jointType));
	}

	if (Array.isArray(options.pattern)) {
		const list = new java.util.ArrayList(options.pattern.length);
		for (const item of options.pattern) {
			list.add(item.native);
		}
		opts.pattern(list);
	}

	if (typeof options?.zIndex === 'number') {
		opts.zIndex(options.zIndex);
	}

	if (options?.startCap?.native) {
		opts.startCap(options.startCap.native);
	}

	if (options?.endCap?.native) {
		opts.endCap(options.endCap.native);
	}

	if (Array.isArray(options?.spans)) {
		opts.addAllSpans(intoNativeStyleSpans(options.spans));
	}
	return opts;
}

export function intoNativeGroundOverlayOptions(options: GroundOverlayOptions) {
	const opts = new com.google.android.gms.maps.model.GroundOverlayOptions();

	if (options?.position) {
		const coords = <Coordinate>options.position;
		opts.position(new com.google.android.gms.maps.model.LatLng(coords.lat, coords.lng), options.width);
	}

	if (typeof options?.width === 'number') {
		opts.position(opts.getLocation(), options.width);
	}

	if (typeof options?.height === 'number') {
		opts.position(opts.getLocation(), opts.getWidth(), options.height);
	}

	if (options?.bounds) {
		opts.positionFromBounds(new com.google.android.gms.maps.model.LatLngBounds(new com.google.android.gms.maps.model.LatLng(options.bounds.southwest.lat, options.bounds.southwest.lng), new com.google.android.gms.maps.model.LatLng(options.bounds.northeast.lat, options.bounds.northeast.lng)));
	}

	if (typeof options?.transparency === 'number') {
		opts.transparency(options.transparency);
	}

	if (typeof options?.anchorU === 'number' || typeof options?.anchorV === 'number') {
		opts.anchor(options?.anchorU ?? opts.getAnchorU(), options?.anchorV ?? opts.getAnchorV());
	}

	if (typeof options?.tappable === 'boolean') {
		opts.clickable(options.tappable);
	}

	if (typeof options?.tappable === 'boolean') {
		opts.clickable(options.tappable);
	}

	if (typeof options?.bearing === 'number') {
		opts.bearing(options.bearing);
	}

	if (options?.image instanceof android.graphics.Bitmap) {
		opts.image(com.google.android.gms.maps.model.BitmapDescriptorFactory.fromBitmap(options?.image));
	} else if (options?.image instanceof ImageSource) {
		opts.image(com.google.android.gms.maps.model.BitmapDescriptorFactory.fromBitmap(options?.image.android));
	}

	if (typeof options?.zIndex === 'number') {
		opts.zIndex(options.zIndex);
	}

	return opts;
}

export function intoNativeTileOverlayOptions(options: TileOverlayOptions) {
	const opts = new com.google.android.gms.maps.model.TileOverlayOptions();

	if (typeof options?.fadeIn === 'boolean') {
		opts.fadeIn(options.fadeIn);
	}

	if (typeof options?.transparency === 'number') {
		opts.transparency(options.transparency);
	}

	if (typeof options?.visible === 'number') {
		opts.visible(options.visible);
	}

	if (options?.tileProvider) {
		opts.tileProvider(options.tileProvider.native);
	}

	if (options?.zIndex) {
		opts.zIndex(options.zIndex);
	}

	return opts;
}

export function deserialize(data) {
	if (data === null || typeof data !== 'object') {
		return data;
	}
	let store;

	switch (data.getClass().getName()) {
		case 'java.lang.String': {
			return String(data);
		}

		case 'java.lang.Boolean': {
			return String(data) === 'true';
		}

		case 'java.lang.Float':
		case 'java.lang.Integer':
		case 'java.lang.Long':
		case 'java.lang.Double':
		case 'java.lang.Short': {
			return Number(data);
		}

		case 'org.json.JSONArray': {
			store = [];
			for (let j = 0; j < data.length(); j++) {
				store[j] = deserialize(data.get(j));
			}
			break;
		}
		case 'org.json.JSONObject': {
			store = {};
			const i = data.keys();
			while (i.hasNext()) {
				const key = i.next();
				store[key] = deserialize(data.get(key));
			}
			break;
		}

		case 'androidx.collection.SimpleArrayMap': {
			const count = data.size();
			for (let l = 0; l < count; l++) {
				const key = data.keyAt(l);
				store[key] = deserialize(data.get(key));
			}
			break;
		}

		case 'androidx.collection.ArrayMap':
		case 'android.os.Bundle':
		case 'java.util.HashMap':
		case 'java.util.Map': {
			store = {};
			const keys = data.keySet().toArray();
			for (let k = 0; k < keys.length; k++) {
				const key = keys[k];
				store[key] = deserialize(data.get(key));
			}
			break;
		}

		case 'java.util.Date': {
			return new Date((data as java.util.Date).getTime());
		}
		default:
			if (typeof data === 'object' && data instanceof java.util.List) {
				const array = [];
				const size = data.size();
				for (let i = 0, n = size; i < n; i++) {
					array[i] = deserialize(data.get(i));
				}
				store = array;
			} else {
				store = null;
			}
			break;
	}
	return store;
}

function numberHasDecimals(item: number) {
	return !(item % 1 === 0);
}

function numberIs64Bit(item: number) {
	return item < -Math.pow(2, 31) + 1 || item > Math.pow(2, 31) - 1;
}

export function serialize(data: any): any {
	let store;
	switch (typeof data) {
		case 'string':
		case 'boolean': {
			if (typeof data === 'string') {
				return java.lang.String.valueOf(data);
			}
			return java.lang.Boolean.valueOf(data);
		}
		case 'number': {
			const hasDecimals = numberHasDecimals(data);
			if (numberIs64Bit(data)) {
				if (hasDecimals) {
					return java.lang.Double.valueOf(data);
				} else {
					return java.lang.Long.valueOf(data);
				}
			} else {
				if (hasDecimals) {
					return java.lang.Float.valueOf(data);
				} else {
					return java.lang.Integer.valueOf(data);
				}
			}
		}

		case 'object': {
			if (!data) {
				return null;
			}

			if (data instanceof Date) {
				return new java.util.Date(data.getTime());
			}

			if (Array.isArray(data)) {
				store = new java.util.ArrayList(data.length);
				for (const item of data) {
					store.add(serialize(item));
				}
				return store;
			}

			if (data.native) {
				return data.native;
			}

			const keys = Object.keys(data);
			store = new java.util.HashMap(keys.length);
			for (const key of keys) {
				const value = data[key];
				store.put(key, serialize(value));
			}
			return store;
		}

		default:
			return null;
	}
}

export interface NativeMapListenerPrimaries {
	onCameraIdle?: () => void;
	onMarkerClick?: (marker: com.google.android.gms.maps.model.Marker) => boolean;
	onPolygonClick?: (polygon: com.google.android.gms.maps.model.Polygon) => void;
	onPolylineClick?: (polyline: com.google.android.gms.maps.model.Polyline) => void;
	onMarkerDragStart?: (marker: com.google.android.gms.maps.model.Marker) => void;
	onMarkerDrag?: (marker: com.google.android.gms.maps.model.Marker) => void;
	onMarkerDragEnd?: (marker: com.google.android.gms.maps.model.Marker) => void;
	onInfoWindowClick?: (marker: com.google.android.gms.maps.model.Marker) => void;
	onInfoWindowLongClick?: (marker: com.google.android.gms.maps.model.Marker) => void;
	onInfoWindowClose?: (marker: com.google.android.gms.maps.model.Marker) => void;
	getInfoWindow?: (marker: com.google.android.gms.maps.model.Marker) => android.view.View | null;
	getInfoContents?: (marker: com.google.android.gms.maps.model.Marker) => android.view.View | null;
	onGroundOverlayClick?: (overlay: com.google.android.gms.maps.model.GroundOverlay) => void;
}

class NativeMapListenerHub {
	primary: NativeMapListenerPrimaries = {};
	cameraIdleListeners = new Set<com.google.android.gms.maps.GoogleMap.OnCameraIdleListener>();
	markerClickListeners = new Set<com.google.android.gms.maps.GoogleMap.OnMarkerClickListener>();
	polygonClickListeners = new Set<com.google.android.gms.maps.GoogleMap.OnPolygonClickListener>();
	polylineClickListeners = new Set<com.google.android.gms.maps.GoogleMap.OnPolylineClickListener>();
	markerDragListeners = new Set<com.google.android.gms.maps.GoogleMap.OnMarkerDragListener>();
	infoWindowClickListeners = new Set<com.google.android.gms.maps.GoogleMap.OnInfoWindowClickListener>();
	infoWindowLongClickListeners = new Set<com.google.android.gms.maps.GoogleMap.OnInfoWindowLongClickListener>();
	infoWindowCloseListeners = new Set<com.google.android.gms.maps.GoogleMap.OnInfoWindowCloseListener>();
	infoWindowAdapters = new Set<com.google.android.gms.maps.GoogleMap.InfoWindowAdapter>();
	groundOverlayClickListeners = new Set<com.google.android.gms.maps.GoogleMap.OnGroundOverlayClickListener>();

	readonly cameraIdleDispatcher = new com.google.android.gms.maps.GoogleMap.OnCameraIdleListener({
		onCameraIdle: () => {
			this.primary.onCameraIdle?.();
			this.cameraIdleListeners.forEach((listener) => listener.onCameraIdle());
		},
	});

	readonly markerClickDispatcher = new com.google.android.gms.maps.GoogleMap.OnMarkerClickListener({
		onMarkerClick: (marker) => {
			let handled = false;
			this.markerClickListeners.forEach((listener) => {
				if (!handled && listener.onMarkerClick(marker)) {
					handled = true;
				}
			});
			if (handled) {
				return true;
			}
			return this.primary.onMarkerClick?.(marker) ?? false;
		},
	});

	readonly polygonClickDispatcher = new com.google.android.gms.maps.GoogleMap.OnPolygonClickListener({
		onPolygonClick: (polygon) => {
			this.polygonClickListeners.forEach((listener) => listener.onPolygonClick(polygon));
			this.primary.onPolygonClick?.(polygon);
		},
	});

	readonly polylineClickDispatcher = new com.google.android.gms.maps.GoogleMap.OnPolylineClickListener({
		onPolylineClick: (polyline) => {
			this.polylineClickListeners.forEach((listener) => listener.onPolylineClick(polyline));
			this.primary.onPolylineClick?.(polyline);
		},
	});

	readonly markerDragDispatcher = new com.google.android.gms.maps.GoogleMap.OnMarkerDragListener({
		onMarkerDragStart: (marker) => {
			this.markerDragListeners.forEach((listener) => listener.onMarkerDragStart(marker));
			this.primary.onMarkerDragStart?.(marker);
		},
		onMarkerDrag: (marker) => {
			this.markerDragListeners.forEach((listener) => listener.onMarkerDrag(marker));
			this.primary.onMarkerDrag?.(marker);
		},
		onMarkerDragEnd: (marker) => {
			this.markerDragListeners.forEach((listener) => listener.onMarkerDragEnd(marker));
			this.primary.onMarkerDragEnd?.(marker);
		},
	});

	readonly infoWindowClickDispatcher = new com.google.android.gms.maps.GoogleMap.OnInfoWindowClickListener({
		onInfoWindowClick: (marker) => {
			this.infoWindowClickListeners.forEach((listener) => listener.onInfoWindowClick(marker));
			this.primary.onInfoWindowClick?.(marker);
		},
	});

	readonly infoWindowLongClickDispatcher = new com.google.android.gms.maps.GoogleMap.OnInfoWindowLongClickListener({
		onInfoWindowLongClick: (marker) => {
			this.infoWindowLongClickListeners.forEach((listener) => listener.onInfoWindowLongClick(marker));
			this.primary.onInfoWindowLongClick?.(marker);
		},
	});

	readonly infoWindowCloseDispatcher = new com.google.android.gms.maps.GoogleMap.OnInfoWindowCloseListener({
		onInfoWindowClose: (marker) => {
			this.infoWindowCloseListeners.forEach((listener) => listener.onInfoWindowClose(marker));
			this.primary.onInfoWindowClose?.(marker);
		},
	});

	readonly infoWindowAdapterDispatcher = new com.google.android.gms.maps.GoogleMap.InfoWindowAdapter({
		getInfoWindow: (marker) => {
			for (const adapter of this.infoWindowAdapters) {
				const view = adapter.getInfoWindow(marker);
				if (view) {
					return view;
				}
			}
			return this.primary.getInfoWindow?.(marker) ?? null;
		},
		getInfoContents: (marker) => {
			for (const adapter of this.infoWindowAdapters) {
				const view = adapter.getInfoContents(marker);
				if (view) {
					return view;
				}
			}
			return this.primary.getInfoContents?.(marker) ?? null;
		},
	});

	readonly groundOverlayClickDispatcher = new com.google.android.gms.maps.GoogleMap.OnGroundOverlayClickListener({
		onGroundOverlayClick: (overlay) => {
			this.groundOverlayClickListeners.forEach((listener) => listener.onGroundOverlayClick(overlay));
			this.primary.onGroundOverlayClick?.(overlay);
		},
	});

	clear() {
		this.primary = {};
		this.cameraIdleListeners.clear();
		this.markerClickListeners.clear();
		this.polygonClickListeners.clear();
		this.polylineClickListeners.clear();
		this.markerDragListeners.clear();
		this.infoWindowClickListeners.clear();
		this.infoWindowLongClickListeners.clear();
		this.infoWindowCloseListeners.clear();
		this.infoWindowAdapters.clear();
		this.groundOverlayClickListeners.clear();
	}
}

const nativeMapListenerHubs: Map<com.google.android.gms.maps.GoogleMap, NativeMapListenerHub> = (globalThis as any).__nsGoogleMapsNativeListenerHubs || ((globalThis as any).__nsGoogleMapsNativeListenerHubs = new Map());

function attachHub(map: com.google.android.gms.maps.GoogleMap, hub: NativeMapListenerHub) {
	map.setOnCameraIdleListener(hub.cameraIdleDispatcher);
	map.setOnMarkerClickListener(hub.markerClickDispatcher);
	map.setOnPolygonClickListener(hub.polygonClickDispatcher);
	map.setOnPolylineClickListener(hub.polylineClickDispatcher);
	map.setOnMarkerDragListener(hub.markerDragDispatcher);
	map.setOnInfoWindowClickListener(hub.infoWindowClickDispatcher);
	map.setOnInfoWindowLongClickListener(hub.infoWindowLongClickDispatcher);
	map.setOnInfoWindowCloseListener(hub.infoWindowCloseDispatcher);
	map.setInfoWindowAdapter(hub.infoWindowAdapterDispatcher);
	map.setOnGroundOverlayClickListener(hub.groundOverlayClickDispatcher);
}

export function registerNativeMapListeners(map: com.google.android.gms.maps.GoogleMap, primary: NativeMapListenerPrimaries): void {
	if (!map) {
		return;
	}
	let hub = nativeMapListenerHubs.get(map);
	if (!hub) {
		hub = new NativeMapListenerHub();
		nativeMapListenerHubs.set(map, hub);
	}
	Object.assign(hub.primary, primary);
	attachHub(map, hub);
}

export function hasNativeMapListeners(map: com.google.android.gms.maps.GoogleMap): boolean {
	return nativeMapListenerHubs.has(map);
}

export function attachNativeMapListeners(map: com.google.android.gms.maps.GoogleMap): void {
	const hub = nativeMapListenerHubs.get(map);
	if (hub) {
		attachHub(map, hub);
	}
}

export function unregisterNativeMapListeners(map: com.google.android.gms.maps.GoogleMap): void {
	const hub = nativeMapListenerHubs.get(map);
	if (hub) {
		// The GoogleMap keeps the dispatchers attached after the view is disposed, so drop what they reference.
		hub.clear();
		nativeMapListenerHubs.delete(map);
	}
}

export function addOnCameraIdleListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnCameraIdleListener): void {
	nativeMapListenerHubs.get(map)?.cameraIdleListeners.add(listener);
}

export function removeOnCameraIdleListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnCameraIdleListener): void {
	nativeMapListenerHubs.get(map)?.cameraIdleListeners.delete(listener);
}

export function addOnMarkerClickListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnMarkerClickListener): void {
	nativeMapListenerHubs.get(map)?.markerClickListeners.add(listener);
}

export function removeOnMarkerClickListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnMarkerClickListener): void {
	nativeMapListenerHubs.get(map)?.markerClickListeners.delete(listener);
}

export function addOnPolygonClickListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnPolygonClickListener): void {
	nativeMapListenerHubs.get(map)?.polygonClickListeners.add(listener);
}

export function removeOnPolygonClickListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnPolygonClickListener): void {
	nativeMapListenerHubs.get(map)?.polygonClickListeners.delete(listener);
}

export function addOnPolylineClickListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnPolylineClickListener): void {
	nativeMapListenerHubs.get(map)?.polylineClickListeners.add(listener);
}

export function removeOnPolylineClickListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnPolylineClickListener): void {
	nativeMapListenerHubs.get(map)?.polylineClickListeners.delete(listener);
}

export function addOnMarkerDragListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnMarkerDragListener): void {
	nativeMapListenerHubs.get(map)?.markerDragListeners.add(listener);
}

export function removeOnMarkerDragListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnMarkerDragListener): void {
	nativeMapListenerHubs.get(map)?.markerDragListeners.delete(listener);
}

export function addOnInfoWindowClickListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnInfoWindowClickListener): void {
	nativeMapListenerHubs.get(map)?.infoWindowClickListeners.add(listener);
}

export function removeOnInfoWindowClickListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnInfoWindowClickListener): void {
	nativeMapListenerHubs.get(map)?.infoWindowClickListeners.delete(listener);
}

export function addOnInfoWindowLongClickListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnInfoWindowLongClickListener): void {
	nativeMapListenerHubs.get(map)?.infoWindowLongClickListeners.add(listener);
}

export function removeOnInfoWindowLongClickListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnInfoWindowLongClickListener): void {
	nativeMapListenerHubs.get(map)?.infoWindowLongClickListeners.delete(listener);
}

export function addOnInfoWindowCloseListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnInfoWindowCloseListener): void {
	nativeMapListenerHubs.get(map)?.infoWindowCloseListeners.add(listener);
}

export function removeOnInfoWindowCloseListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnInfoWindowCloseListener): void {
	nativeMapListenerHubs.get(map)?.infoWindowCloseListeners.delete(listener);
}

/** Adapters are asked in registration order; the first non-null view wins, then the map's own adapter. */
export function addInfoWindowAdapter(map: com.google.android.gms.maps.GoogleMap, adapter: com.google.android.gms.maps.GoogleMap.InfoWindowAdapter): void {
	nativeMapListenerHubs.get(map)?.infoWindowAdapters.add(adapter);
}

export function removeInfoWindowAdapter(map: com.google.android.gms.maps.GoogleMap, adapter: com.google.android.gms.maps.GoogleMap.InfoWindowAdapter): void {
	nativeMapListenerHubs.get(map)?.infoWindowAdapters.delete(adapter);
}

export function addOnGroundOverlayClickListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnGroundOverlayClickListener): void {
	nativeMapListenerHubs.get(map)?.groundOverlayClickListeners.add(listener);
}

export function removeOnGroundOverlayClickListener(map: com.google.android.gms.maps.GoogleMap, listener: com.google.android.gms.maps.GoogleMap.OnGroundOverlayClickListener): void {
	nativeMapListenerHubs.get(map)?.groundOverlayClickListeners.delete(listener);
}

type ListenerSlot = [iface: java.lang.Class<any>, add: (map: com.google.android.gms.maps.GoogleMap, listener: any) => void, remove: (map: com.google.android.gms.maps.GoogleMap, listener: any) => void];

function managerListenerSlots(): ListenerSlot[] {
	const GoogleMap = com.google.android.gms.maps.GoogleMap;
	return [
		[GoogleMap.OnMarkerClickListener.class, addOnMarkerClickListener, removeOnMarkerClickListener],
		[GoogleMap.OnPolygonClickListener.class, addOnPolygonClickListener, removeOnPolygonClickListener],
		[GoogleMap.OnPolylineClickListener.class, addOnPolylineClickListener, removeOnPolylineClickListener],
		[GoogleMap.OnMarkerDragListener.class, addOnMarkerDragListener, removeOnMarkerDragListener],
		[GoogleMap.OnInfoWindowClickListener.class, addOnInfoWindowClickListener, removeOnInfoWindowClickListener],
		[GoogleMap.OnInfoWindowLongClickListener.class, addOnInfoWindowLongClickListener, removeOnInfoWindowLongClickListener],
		[GoogleMap.OnInfoWindowCloseListener.class, addOnInfoWindowCloseListener, removeOnInfoWindowCloseListener],
		[GoogleMap.InfoWindowAdapter.class, addInfoWindowAdapter, removeInfoWindowAdapter],
		[GoogleMap.OnGroundOverlayClickListener.class, addOnGroundOverlayClickListener, removeOnGroundOverlayClickListener],
	];
}

/**
 * Registers an android-maps-utils object manager (`MarkerManager`, `PolygonManager`, …) for every
 * map listener interface it implements. Those managers install themselves as the map's listeners
 * from a task posted to the main looper when they are constructed, so the caller must also call
 * `attachNativeMapListeners` from a task posted after the manager was created.
 */
export function addMapObjectManagerListeners(map: com.google.android.gms.maps.GoogleMap, manager: any): void {
	for (const [iface, add] of managerListenerSlots()) {
		if (iface.isInstance(manager)) {
			add(map, manager);
		}
	}
}

export function removeMapObjectManagerListeners(map: com.google.android.gms.maps.GoogleMap, manager: any): void {
	for (const [iface, , remove] of managerListenerSlots()) {
		if (iface.isInstance(manager)) {
			remove(map, manager);
		}
	}
}
