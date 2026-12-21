import { ImageAsset, Application, AndroidApplication, Utils, File, knownFolders, ImageSource } from '@nativescript/core';
import * as permissions from '@nativescript-community/perms';

import { ImagePickerMediaType, Options, AuthorizationResult, ImagePickerBase, ImagePickerSelection } from './common';
export * from './common';
let copyToAppFolder;
let renameFileTo;
let onProgress: Options['onProgress'];

const videoFiles = {
	mp4: true,
	mov: true,
	avi: true,
	mkv: true,
	wmv: true,
	flv: true,
	m4v: true,
	'3gp': true,
	'3g2': true,
	mpeg: true,
	mpeg4: true,
	mpeg2: true,
};
class UriHelper {
	public static _calculateFileUri(uri: android.net.Uri) {
		const DocumentsContract = (<any>android.provider).DocumentsContract;
		const isKitKat = android.os.Build.VERSION.SDK_INT >= 19; // android.os.Build.VERSION_CODES.KITKAT

		if (isKitKat && DocumentsContract.isDocumentUri(Utils.android.getApplicationContext(), uri)) {
			let docId, id, type;
			let contentUri: android.net.Uri = null;

			// ExternalStorageProvider
			if (UriHelper.isExternalStorageDocument(uri)) {
				docId = DocumentsContract.getDocumentId(uri);
				id = docId.split(':')[1];
				type = docId.split(':')[0];

				if ('primary' === type.toLowerCase()) {
					return android.os.Environment.getExternalStorageDirectory() + '/' + id;
				} else {
					if (android.os.Build.VERSION.SDK_INT > 23) {
						(this.getContentResolver() as any).takePersistableUriPermission(uri, android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION | android.content.Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
						const externalMediaDirs = Utils.android.getApplicationContext().getExternalMediaDirs();
						if (externalMediaDirs.length > 1) {
							let filePath = externalMediaDirs[1].getAbsolutePath();
							filePath = filePath.substring(0, filePath.indexOf('Android')) + id;
							return filePath;
						}
					}
				}
			}
			// DownloadsProvider
			else if (UriHelper.isDownloadsDocument(uri)) {
				return UriHelper.getDataColumn(uri, null, null, true);
			}
			// MediaProvider
			else if (UriHelper.isMediaDocument(uri)) {
				docId = DocumentsContract.getDocumentId(uri);
				const split = docId.split(':');
				type = split[0];
				id = split[1];

				if ('image' === type) {
					contentUri = android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
				} else if ('video' === type) {
					contentUri = android.provider.MediaStore.Video.Media.EXTERNAL_CONTENT_URI;
				} else if ('audio' === type) {
					contentUri = android.provider.MediaStore.Audio.Media.EXTERNAL_CONTENT_URI;
				}

				const selection = '_id=?';
				const selectionArgs = [id];

				return UriHelper.getDataColumn(contentUri, selection, selectionArgs, false);
			}
		} else {
			// MediaStore (and general)
			if ('content' === uri.getScheme()) {
				return UriHelper.getDataColumn(uri, null, null, false);
			}
			// FILE
			else if ('file' === uri.getScheme()) {
				return uri.getPath();
			}
		}

		return undefined;
	}

	private static getDataColumn(uri: android.net.Uri, selection, selectionArgs, isDownload: boolean) {
		let cursor = null;
		let filePath: string;
		if (isDownload) {
			const columns = ['_display_name'];
			try {
				cursor = this.getContentResolver().query(uri, columns, selection, selectionArgs, null);
				if (cursor != null && cursor.moveToFirst()) {
					const column_index = cursor.getColumnIndexOrThrow(columns[0]);
					filePath = cursor.getString(column_index);
					if (filePath) {
						const dl = android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOWNLOADS);
						filePath = `${dl}/${filePath}`;
						return filePath;
					}
				}
			} catch (e) {
				console.log(e);
			} finally {
				if (cursor) {
					cursor.close();
				}
			}
		} else {
			const columns = [android.provider.MediaStore.MediaColumns.DATA];
			let filePath;

			try {
				cursor = this.getContentResolver().query(uri, columns, selection, selectionArgs, null);
				if (cursor != null && cursor.moveToFirst()) {
					const column_index = cursor.getColumnIndexOrThrow(columns[0]);
					filePath = cursor.getString(column_index);
					if (filePath) {
						return filePath;
					}
				}
			} catch (e) {
				console.log(e);
			} finally {
				if (cursor) {
					cursor.close();
				}
			}
		}
		return undefined;
	}

	private static isExternalStorageDocument(uri: android.net.Uri) {
		return 'com.android.externalstorage.documents' === uri.getAuthority();
	}

	private static isDownloadsDocument(uri: android.net.Uri) {
		return 'com.android.providers.downloads.documents' === uri.getAuthority();
	}

	private static isMediaDocument(uri: android.net.Uri) {
		return 'com.android.providers.media.documents' === uri.getAuthority();
	}

	private static getContentResolver(): android.content.ContentResolver {
		return Application.android.nativeApp.getContentResolver();
	}
}

// Builds the selection for one picked asset. The optional copy into the app
// folder runs on a background thread via File.copy(); only the video thumbnail
// and duration are still read on the main thread, because Android offers no
// asynchronous API for them and JavaScript cannot run on a Java worker thread.
async function toSelection(selectedAsset: ImageAsset, total: number, index?: number): Promise<ImagePickerSelection> {
	const file = File.fromPath(selectedAsset.android);

	const item: ImagePickerSelection = {
		asset: selectedAsset,
		filename: file.name,
		originalFilename: file.name,
		type: videoFiles[file.extension.replace('.', '')] ? 'video' : 'image',
		path: file.path,
		filesize: file.size,
	};

	if (copyToAppFolder) {
		const filename = targetFilename(file.name, index);
		// getFolder() creates the destination folder if it does not exist yet.
		const newPath = knownFolders.documents().getFolder(copyToAppFolder).path + '/' + filename;
		await file.copy(newPath);
		item.filename = filename;
		item.path = newPath;
		item.asset.android = newPath;
		item.filesize = new java.io.File(newPath).length();
	}

	if (item.type == 'video') {
		readVideoInfo(item);
	}
	// Android has no download progress to report, so the only
	// notification per item is that it has finished.
	onProgress?.({ index: index ?? 0, total, fraction: 1 });
	return item;
}

// Thumbnail and duration are best effort: a video the retriever cannot read
// still resolves as a selection, just without them.
function readVideoInfo(item: ImagePickerSelection) {
	const retriever = new android.media.MediaMetadataRetriever();
	try {
		if (item.path.startsWith('content://')) {
			retriever.setDataSource(Utils.android.getApplicationContext(), android.net.Uri.parse(item.path));
		} else {
			retriever.setDataSource(item.path);
		}
		const frame = videoThumbnailFrame(retriever);
		if (frame) {
			item.thumbnail = new ImageSource(frame);
		}
		const duration = parseInt(retriever.extractMetadata(android.media.MediaMetadataRetriever.METADATA_KEY_DURATION));
		if (!isNaN(duration)) {
			item.duration = duration / 1000;
		}
	} catch (e) {
		console.warn(`imagepicker: could not read video info for ${item.path}: ${e?.message ?? e}`);
	} finally {
		try {
			retriever.release();
		} catch (e) {
			// release() is declared to throw IOException on API 29+
		}
	}
}

// Matches the bounds of the MINI_KIND thumbnails; a full-resolution frame of a 4K video is ~33 MB.
const THUMBNAIL_MAX_WIDTH = 512;
const THUMBNAIL_MAX_HEIGHT = 384;

function videoThumbnailFrame(retriever: android.media.MediaMetadataRetriever): android.graphics.Bitmap | null {
	const MMR = android.media.MediaMetadataRetriever;
	if (android.os.Build.VERSION.SDK_INT >= 27) {
		// getScaledFrameAtTime also scales smaller videos up, so only use it when the video exceeds the bounds.
		// Width/height are reported before rotation, hence the orientation-agnostic comparison.
		const w = parseInt(retriever.extractMetadata(MMR.METADATA_KEY_VIDEO_WIDTH));
		const h = parseInt(retriever.extractMetadata(MMR.METADATA_KEY_VIDEO_HEIGHT));
		if (w > 0 && h > 0 && Math.max(w, h) <= THUMBNAIL_MAX_WIDTH && Math.min(w, h) <= THUMBNAIL_MAX_HEIGHT) {
			return retriever.getFrameAtTime(-1, MMR.OPTION_CLOSEST_SYNC);
		}
		return retriever.getScaledFrameAtTime(-1, MMR.OPTION_CLOSEST_SYNC, THUMBNAIL_MAX_WIDTH, THUMBNAIL_MAX_HEIGHT);
	}
	const frame = retriever.getFrameAtTime();
	if (!frame) {
		return null;
	}
	const scale = Math.min(THUMBNAIL_MAX_WIDTH / frame.getWidth(), THUMBNAIL_MAX_HEIGHT / frame.getHeight());
	if (scale >= 1) {
		return frame;
	}
	const scaled = android.graphics.Bitmap.createScaledBitmap(frame, Math.max(1, Math.round(frame.getWidth() * scale)), Math.max(1, Math.round(frame.getHeight() * scale)), true);
	if (scaled !== frame) {
		frame.recycle();
	}
	return scaled;
}

function targetFilename(original: string, index?: number): string {
	if (!renameFileTo) {
		return original;
	}
	const extension = original.split('.').pop();
	return index || index === 0 ? renameFileTo + '-' + index + '.' + extension : renameFileTo + '.' + extension;
}

export class ImagePicker extends ImagePickerBase {
	private _options: Options;

	constructor(options: Options) {
		super();
		this._options = options;
		copyToAppFolder = options.copyToAppFolder;
		renameFileTo = options.renameFileTo;
		onProgress = options.onProgress;
	}

	get mode(): string {
		return this._options && this._options.mode && this._options.mode.toLowerCase() === 'single' ? 'single' : 'multiple';
	}

	get mediaType(): string {
		const mediaType = this._options && 'mediaType' in this._options ? this._options.mediaType : ImagePickerMediaType.Any;
		if (mediaType === ImagePickerMediaType.Image) {
			return 'image/*';
		} else if (mediaType === ImagePickerMediaType.Video) {
			return 'video/*';
		} else {
			return '*/*';
		}
	}

	get mimeTypes() {
		const length = this.mediaType === '*/*' ? 2 : 1;
		const mimeTypes = Array.create(java.lang.String, length);

		if (this.mediaType === '*/*') {
			mimeTypes[0] = 'image/*';
			mimeTypes[1] = 'video/*';
		} else {
			mimeTypes[0] = this.mediaType;
		}
		return mimeTypes;
	}
	get maximumNumberOfSelection() {
		if (this._options.maximumNumberOfSelection && this._options.maximumNumberOfSelection > 0) {
			return this._options.maximumNumberOfSelection;
		}

		return 0;
	}
	private get usePhotoPicker(): boolean {
		return this._options?.android?.use_photo_picker && Utils.SDK_VERSION >= 33;
	}
	authorize(): Promise<AuthorizationResult> {
		if (this.usePhotoPicker) {
			return Promise.resolve({ details: null, authorized: true });
		} else {
			let requested: { [key: string]: permissions.PermissionOptions } = {};
			if (Utils.SDK_VERSION >= 33 && Utils.android.getApplicationContext().getApplicationInfo().targetSdkVersion >= 33) {
				const mediaPerms = {
					photo: { reason: 'To pick images from your gallery' },
					video: { reason: 'To pick videos from your gallery' },
				};
				if (this.mediaType === 'image/*') {
					requested['photo'] = mediaPerms['photo'];
				} else if (this.mediaType === 'video/*') {
					requested['video'] = mediaPerms['video'];
				} else {
					requested = mediaPerms;
				}

				return permissions.request(requested).then((result) => this.mapResult(result));
			} else if ((<any>android).os.Build.VERSION.SDK_INT >= 23) {
				requested['storage'] = { read: true, write: false };
				return permissions.request(requested).then((result) => this.mapResult(result));
			} else {
				return Promise.resolve({ details: null, authorized: true });
			}
		}
	}

	present(): Promise<ImagePickerSelection[]> {
		return new Promise((resolve, reject) => {
			if (this.usePhotoPicker) {
				const REQUEST_LAUNCH_LIBRARY = 13003;

				Application.android.on(Application.android.activityResultEvent, onResult);

				function onResult(args) {
					let requestCode = args.requestCode;
					if (requestCode === REQUEST_LAUNCH_LIBRARY) {
						let resultCode = args.resultCode;
						if (resultCode == android.app.Activity.RESULT_OK) {
							try {
								let data = args.intent;
								let uris = new Array<string>();
								let clip = data.getClipData();
								if (clip) {
									let count = clip.getItemCount();
									for (let i = 0; i < count; i++) {
										let clipItem = clip.getItemAt(i);
										if (clipItem) {
											let uri = clipItem.getUri();
											if (uri) {
												uris.push(uri.toString());
											}
										}
									}
								} else {
									const uriData = data.getData();
									const uri = uriData.toString();
									uris = [uri];
								}

								Application.android.off(Application.android.activityResultEvent, onResult);
								Promise.all(uris.map((uri, i) => toSelection(new ImageAsset(uri), uris.length, i))).then(resolve, reject);
							} catch (e) {
								Application.android.off(Application.android.activityResultEvent, onResult);
								reject(e);
							}
						} else {
							Application.android.off(Application.android.activityResultEvent, onResult);
							reject(new Error('Image picker activity result code ' + resultCode));
							return;
						}
					}
				}
				let mediaType: androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia.VisualMediaType;

				if (this.mediaType === 'image/*') {
					mediaType = androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia.ImageOnly.INSTANCE;
				} else if (this.mediaType === 'video/*') {
					mediaType = androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia.VideoOnly.INSTANCE;
				} else {
					mediaType = androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia.ImageAndVideo.INSTANCE;
				}

				const mediaRequest = new androidx.activity.result.PickVisualMediaRequest.Builder().setMediaType(mediaType).build();
				let libraryIntent: android.content.Intent;
				const maximumNumberOfSelection = this.maximumNumberOfSelection;
				if (this.mode === 'multiple' && maximumNumberOfSelection !== 1) {
					if (this.maximumNumberOfSelection > 0) {
						libraryIntent = new androidx.activity.result.contract.ActivityResultContracts.PickMultipleVisualMedia(this.maximumNumberOfSelection).createIntent(Utils.android.getApplicationContext(), mediaRequest);
					} else {
						libraryIntent = new androidx.activity.result.contract.ActivityResultContracts.PickMultipleVisualMedia().createIntent(Utils.android.getApplicationContext(), mediaRequest);
					}
				} else {
					libraryIntent = new androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia().createIntent(Utils.android.getApplicationContext(), mediaRequest);
				}

				Utils.android.getCurrentActivity().startActivityForResult(libraryIntent, REQUEST_LAUNCH_LIBRARY);
			} else {
				// WARNING: If we want to support multiple pickers we will need to have a range of IDs here:
				let RESULT_CODE_PICKER_IMAGES = 9192;

				Application.android.on(Application.android.activityResultEvent, onResult);

				function onResult(args) {
					let requestCode = args.requestCode;
					let resultCode = args.resultCode;
					let data = args.intent;

					if (requestCode === RESULT_CODE_PICKER_IMAGES) {
						if (resultCode === android.app.Activity.RESULT_OK) {
							try {
								// Resolve every URI before starting any copy, so a failure here
								// cannot leave copies running with nobody listening for the result.
								const useHelper = (<any>android).os.Build.VERSION.SDK_INT <= 28;
								const toPath = (uri: android.net.Uri) => (useHelper ? UriHelper._calculateFileUri(uri) : uri.toString());
								const paths: string[] = [];
								let clip = data.getClipData();
								if (clip) {
									let count = clip.getItemCount();
									for (let i = 0; i < count; i++) {
										let clipItem = clip.getItemAt(i);
										let uri = clipItem ? clipItem.getUri() : null;
										if (uri) {
											paths.push(toPath(uri));
										}
									}
								} else {
									paths.push(toPath(data.getData()));
								}

								Application.android.off(AndroidApplication.activityResultEvent, onResult);
								const pending = clip ? paths.map((path, i) => toSelection(new ImageAsset(path), paths.length, i)) : paths.map((path) => toSelection(new ImageAsset(path), 1));
								Promise.all(pending).then(resolve, reject);
								return;
							} catch (e) {
								Application.android.off(Application.android.activityResultEvent, onResult);
								reject(e);
								return;
							}
						} else {
							Application.android.off(Application.android.activityResultEvent, onResult);
							reject(new Error('Image picker activity result code ' + resultCode));
							return;
						}
					}
				}

				let Intent = android.content.Intent;
				let intent = new Intent();
				intent.setType(this.mediaType);

				// not in platform-declaration typings
				intent.putExtra(android.content.Intent.EXTRA_MIME_TYPES, this.mimeTypes);

				// TODO: Use (<any>android).content.Intent.EXTRA_ALLOW_MULTIPLE
				if (this.mode === 'multiple') {
					intent.putExtra('android.intent.extra.ALLOW_MULTIPLE', true);
				}

				if (this._options.showAdvanced) {
					intent.putExtra('android.content.extra.SHOW_ADVANCED', true);
				}

				intent.putExtra(android.content.Intent.EXTRA_LOCAL_ONLY, true);
				intent.setAction('android.intent.action.OPEN_DOCUMENT');
				intent.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION | android.content.Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
				let chooser = Intent.createChooser(intent, 'Select Picture');
				Utils.android.getCurrentActivity().startActivityForResult(intent, RESULT_CODE_PICKER_IMAGES);
			}
		});
	}
}

export function create(options?: Options): ImagePicker {
	return new ImagePicker(options);
}
