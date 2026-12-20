import { NativeScriptConfig } from '@nativescript/core';

export default {
	ios: {
		SPMPackages: [
			{
				name: 'GoogleMapsUtils',
				libs: ['GoogleMapsUtils'],
				repositoryURL: 'https://github.com/googlemaps/google-maps-ios-utils',
				version: '7.1.3',
			},
		],
	},
} as NativeScriptConfig;
