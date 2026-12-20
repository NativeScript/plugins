import { Color } from '@nativescript/core';
import { Coordinate } from '@nativescript/google-maps';
import { intoNativeColor } from '../utils/common';

export interface IGradient {
	color: Color | string;
	stop: number;
}

/**
 * A coordinate with an associated intensity/weight, used for weighted heatmaps.
 * `intensity` defaults to `1`.
 */
export interface WeightedLatLng {
	coordinate: Coordinate;
	intensity?: number;
}

export interface HeatmapOptions {
	/** Uniform-weight points. Each is treated as a {@link WeightedLatLng} with intensity `1`. */
	coordinates?: Coordinate[];
	/** Weighted points, combined with `coordinates` if both are provided. */
	weightedData?: WeightedLatLng[];
	opacity?: number;
	radius?: number;
	maxIntensity?: number;
	gradient?: IGradient[];
}

export interface IHeatmapTileProvider {
	setData: (coordinates: Coordinate[]) => void;
	setWeightedData: (data: WeightedLatLng[]) => void;
	setGradient: (gradient: IGradient[]) => void;
	opacity: number;
	radius: number;
	maxIntensity: number;
	getTile: (x: number, y: number, z: number) => any;
}

export function heatmapGradientParts(gradients: IGradient[]): { colors: any[]; stops: number[] } {
	return gradients.reduce<{ colors: any[]; stops: number[] }>(
		(acc, gradient) => {
			acc.colors.push(intoNativeColor(gradient.color));
			acc.stops.push(gradient.stop);

			return acc;
		},
		{ colors: [], stops: [] },
	);
}
