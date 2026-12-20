import { Coordinate, ITileProvider } from '@nativescript/google-maps';
import { HeatmapOptions, IGradient, IHeatmapTileProvider, WeightedLatLng, heatmapGradientParts } from './common';

export * from './common';

/** Builds a `GMUWeightedLatLng[]` from plain coordinates and/or weighted points. */
function intoNativeWeightedData(coordinates?: Coordinate[], weightedData?: WeightedLatLng[]): GMUWeightedLatLng[] {
	const data: GMUWeightedLatLng[] = [];
	coordinates?.forEach((coordinate) => {
		data.push(GMUWeightedLatLng.alloc().initWithCoordinateIntensity({ latitude: coordinate.lat, longitude: coordinate.lng }, 1.0));
	});
	weightedData?.forEach((point) => {
		data.push(GMUWeightedLatLng.alloc().initWithCoordinateIntensity({ latitude: point.coordinate.lat, longitude: point.coordinate.lng }, point.intensity ?? 1.0));
	});
	return data;
}

export function intoNativeHeatmapProvider(options: HeatmapOptions) {
	if (!options?.coordinates && !options?.weightedData) {
		return;
	}
	// GMU's defaults (gradient, radius 20, opacity 0.7) match android-maps-utils', so only overrides are applied.
	const heatmap = GMUHeatmapTileLayer.alloc().init();

	if (Array.isArray(options.gradient) && options.gradient.length > 0) {
		heatmap.gradient = intoNativeHeatmapGradient(options.gradient);
	}
	if (typeof options.opacity === 'number') {
		heatmap.opacity = options.opacity;
	}
	if (typeof options.radius === 'number') {
		heatmap.radius = options.radius;
	}
	if (typeof options?.maxIntensity === 'number') {
		heatmap.maximumZoomIntensity = options.maxIntensity;
	}
	heatmap.weightedData = intoNativeWeightedData(options.coordinates, options.weightedData) as any;

	return heatmap;
}

export class HeatmapTileProvider implements ITileProvider, IHeatmapTileProvider {
	#native: GMUHeatmapTileLayer;
	#opacity: number;
	#radius: number;
	#maxIntensity: number;

	constructor(options?: HeatmapOptions) {
		this.#native = intoNativeHeatmapProvider(options);
		this.#opacity = options?.opacity ?? 0.7;
		this.#radius = options?.radius ?? 20;
		this.#maxIntensity = options?.maxIntensity;
	}

	static fromNative(nativeHeatmap: GMUHeatmapTileLayer) {
		if (nativeHeatmap instanceof GMUHeatmapTileLayer) {
			const heatmapTileProvider = new HeatmapTileProvider();
			heatmapTileProvider.#native = nativeHeatmap;
			return heatmapTileProvider;
		}
		return null;
	}

	get native() {
		return this.#native;
	}

	// GMUHeatmapTileLayer only rebuilds from its data/radius/gradient/intensity settings when `map` is
	// assigned, so a layer that is already on a map has to be re-added for those changes to show.
	#refresh() {
		const map = this.#native?.map;
		if (map) {
			this.#native.map = null;
			this.#native.map = map;
			this.#native.clearTileCache();
		}
	}

	get android() {
		return null;
	}

	get ios() {
		return this.native;
	}

	get opacity(): number {
		return this.#opacity;
	}
	set opacity(opacity: number) {
		this.#opacity = opacity;
		this.native.opacity = opacity;
	}

	setGradient(gradients: IGradient[]): void {
		this.native.gradient = intoNativeHeatmapGradient(gradients);
		this.#refresh();
	}

	get radius(): number {
		return this.#radius;
	}
	set radius(radius: number) {
		this.#radius = radius;
		this.native.radius = radius;
		this.#refresh();
	}

	get maxIntensity(): number {
		return this.#maxIntensity;
	}
	set maxIntensity(maxIntensity: number) {
		this.#maxIntensity = maxIntensity;
		this.native.maximumZoomIntensity = maxIntensity;
		this.#refresh();
	}

	setData(coordinates: Coordinate[]): void {
		this.native.weightedData = intoNativeWeightedData(coordinates) as any;
		this.#refresh();
	}

	setWeightedData(data: WeightedLatLng[]): void {
		this.native.weightedData = intoNativeWeightedData(undefined, data) as any;
		this.#refresh();
	}

	getTile(x: number, y: number, z: number): UIImage {
		return this.native.tileForXYZoom(x, y, z);
	}
}

export function intoNativeHeatmapGradient(gradients: IGradient[]): GMUGradient {
	const { colors, stops } = heatmapGradientParts(gradients);
	return GMUGradient.alloc().initWithColorsStartPointsColorMapSize(colors, stops, 256);
}
