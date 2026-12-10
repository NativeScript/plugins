import { ImageAsset, View, Utils, Application, path, knownFolders, ImageSource } from '@nativescript/core';
import { AuthorizationResult, ImagePickerBase, ImagePickerMediaType, ImagePickerSelection, Options } from './common';
import { getFile } from '@nativescript/core/http';
import * as permissions from '@nativescript-community/perms';
export * from './common';
type FileMap = {
	[key: string]: ImagePickerSelection;
};
const defaultAssetCollectionSubtypes: NSArray<any> = NSArray.arrayWithArray(<any>[PHAssetCollectionSubtype.SmartAlbumRecentlyAdded, PHAssetCollectionSubtype.SmartAlbumUserLibrary, PHAssetCollectionSubtype.AlbumMyPhotoStream, PHAssetCollectionSubtype.SmartAlbumFavorites, PHAssetCollectionSubtype.SmartAlbumPanoramas, PHAssetCollectionSubtype.SmartAlbumBursts, PHAssetCollectionSubtype.AlbumCloudShared, PHAssetCollectionSubtype.SmartAlbumSelfPortraits, PHAssetCollectionSubtype.SmartAlbumScreenshots, PHAssetCollectionSubtype.SmartAlbumLivePhotos]);
let copyToAppFolder;
let renameFileTo;
let augmentedAssetsInfo;
let resolveWhenDismissed;
let fileMap: FileMap = {};
export class ImagePicker extends ImagePickerBase {
	_imagePickerController: QBImagePickerController | PHPickerViewController;
	_hostView: View;
	_delegate: ImagePickerControllerDelegate | ImagePickerPHPickerDelegate;

	// lazy-load latest frame.topmost() if _hostName is not used
	get hostView() {
		return this._hostView;
	}

	get hostController(): UIViewController {
		let vc = Application.ios.rootController;
		while (vc && vc.presentedViewController) {
			vc = vc.presentedViewController;
		}
		return vc;
	}

	constructor(options: Options = {}, hostView: View) {
		super();
		this._hostView = hostView;
		copyToAppFolder = options.copyToAppFolder || false;
		renameFileTo = options.renameFileTo || false;
		augmentedAssetsInfo = options.augmentedAssetsInfo ?? true;
		resolveWhenDismissed = options.resolveWhenDismissed ?? false;
		this._imagePickerController = __VISIONOS__ ? createPHPickerController(options) : createQBImagePickerController(options);
	}

	authorize(): Promise<AuthorizationResult> {
		console.log('authorizing...');
		return permissions.request('photo').then((result) => this.mapResult(result));
	}

	present(): Promise<ImagePickerSelection[]> {
		fileMap = {};
		return new Promise<ImagePickerSelection[]>((resolve, reject) => {
			if (__VISIONOS__) {
				this._delegate = ImagePickerPHPickerDelegate.initWithOwner(this, resolve, reject);
				(<PHPickerViewController>this._imagePickerController).delegate = <any>this._delegate;
			} else {
				this._delegate = ImagePickerControllerDelegate.initWithOwner(this, resolve, reject);
				(<QBImagePickerController>this._imagePickerController).delegate = this._delegate;
			}

			this.hostController.presentViewControllerAnimatedCompletion(this._imagePickerController, true, null);
		});
	}

	_cleanup() {
		this._imagePickerController = null;
		this._delegate = null;
	}
}

function createQBImagePickerController(options: Options): QBImagePickerController {
	const imagePickerController = QBImagePickerController.alloc().init();

	imagePickerController.assetCollectionSubtypes = defaultAssetCollectionSubtypes;
	imagePickerController.mediaType = options.mediaType ? <QBImagePickerMediaType>options.mediaType.valueOf() : QBImagePickerMediaType.Any;
	imagePickerController.allowsMultipleSelection = options.mode !== 'single';
	imagePickerController.minimumNumberOfSelection = options.minimumNumberOfSelection || 0;
	imagePickerController.maximumNumberOfSelection = options.maximumNumberOfSelection || 0;
	imagePickerController.showsNumberOfSelectedAssets = options.showsNumberOfSelectedAssets || true;
	imagePickerController.numberOfColumnsInPortrait = options.numberOfColumnsInPortrait || imagePickerController.numberOfColumnsInPortrait;
	imagePickerController.numberOfColumnsInLandscape = options.numberOfColumnsInLandscape || imagePickerController.numberOfColumnsInLandscape;
	imagePickerController.prompt = options.prompt || imagePickerController.prompt;
	return imagePickerController;
}

@NativeClass()
class ImagePickerControllerDelegate extends NSObject implements QBImagePickerControllerDelegate {
	_resolve: any;
	_reject: any;
	owner: WeakRef<ImagePicker>;

	qb_imagePickerControllerDidCancel?(imagePickerController: QBImagePickerController): void {
		imagePickerController.dismissViewControllerAnimatedCompletion(true, () => {
			if (this._reject) {
				this._reject(new Error('Canceled'));
			}

			if (imagePicker) {
				imagePicker._cleanup();
			}
			imagePicker = null;
		});
	}

	async qb_imagePickerControllerDidFinishPickingAssets?(imagePickerController: QBImagePickerController, iosAssets: NSArray<any>) {
		for (let i = 0; i < iosAssets.count; i++) {
			const pickerSelection = await selectionFromPHAsset(iosAssets.objectAtIndex(i));
			fileMap[pickerSelection.originalFilename] = pickerSelection;
		}
		await finishPicking(imagePickerController, iosAssets.count, this._resolve);
	}

	// QBImagePickerController is not linked on visionOS.
	static ObjCProtocols = __VISIONOS__ ? [] : [QBImagePickerControllerDelegate];

	static initWithOwner(owner: ImagePicker, resolve, reject) {
		const delegate = new ImagePickerControllerDelegate();
		delegate.owner = new WeakRef(owner);
		delegate._resolve = resolve;
		delegate._reject = reject;
		return delegate;
	}
}

async function selectionFromPHAsset(phAssetImage: PHAsset): Promise<ImagePickerSelection> {
	const asset = new ImageAsset(phAssetImage);
	// this fixes the image aspect ratio in tns-core-modules version < 4.0
	if (!asset.options) asset.options = { keepAspectRatio: true };
	const existingFileName = phAssetImage.valueForKey('filename');
	const pickerSelection: ImagePickerSelection = {
		asset: asset,
		type: phAssetImage.mediaType == 2 ? 'video' : 'image',
		filename: existingFileName,
		originalFilename: existingFileName,
		filesize: 0,
		path: '',
	};
	if (pickerSelection.type == 'video') pickerSelection.duration = parseInt(phAssetImage.duration.toFixed(0));
	if (pickerSelection.type == 'video') {
		const manager = new PHImageManager();
		const options = new PHVideoRequestOptions();
		options.networkAccessAllowed = true;
		await new Promise<void>((resolve) => {
			manager.requestAVAssetForVideoOptionsResultHandler(phAssetImage, options, (urlAsset: AVURLAsset, audioMix, info) => {
				// Photos can append a fragment to the asset URL; it is not part of the file path.
				pickerSelection.path = urlAsset.URL.toString().replace('file://', '').split('#')[0];
				resolve();
			});
		});
	} else {
		const imageOptions = new PHContentEditingInputRequestOptions();
		imageOptions.networkAccessAllowed = true;
		await new Promise<void>((resolve) => {
			phAssetImage.requestContentEditingInputWithOptionsCompletionHandler(imageOptions, (thing) => {
				pickerSelection.path = thing.fullSizeImageURL.toString().replace('file://', '');
				resolve();
			});
		});
	}
	return pickerSelection;
}

async function finishPicking(imagePickerController: UIViewController, selectedCount: number, resolvedFunction: (value: ImagePickerSelection[]) => void) {
	let wasDismissed = false;
	const closePromise = new Promise<void>((resolve) => {
		imagePickerController.dismissViewControllerAnimatedCompletion(true, () => {
			wasDismissed = true;
			resolve();
			if (imagePicker) {
				imagePicker._cleanup();
			}
			imagePicker = null;
			// FIX: possible memory issue when picking images many times.
			// Not the best solution, but the only one working for now
			// https://github.com/NativeScript/nativescript-imagepicker/issues/222
			setTimeout(Utils.GC, 200);
		});
	});
	if (resolvedFunction) {
		if (!copyToAppFolder && augmentedAssetsInfo === false) {
			if (resolveWhenDismissed && !wasDismissed) {
				await closePromise;
			}
			return resolvedFunction?.(Object.values(fileMap));
		}
		const promises = [];
		let count = 0;
		for (const key in fileMap) {
			const item = fileMap[key];
			const folder = knownFolders.documents();
			const extension = item.filename.split('.').pop();
			let filename = renameFileTo ? renameFileTo + '.' + extension : item.filename;
			if (selectedCount > 1) filename = renameFileTo ? renameFileTo + '-' + count + '.' + extension : item.filename;
			fileMap[item.filename].filename = filename;
			const fileManager = new NSFileManager();
			if (copyToAppFolder) {
				const filePath = path.join(folder.path + '/' + copyToAppFolder, filename);
				promises.push(
					getFile('file://' + item.path, filePath)
						.then((result) => {
							fileMap[item.originalFilename].path = filePath;
							fileMap[item.originalFilename].filesize = fileManager.attributesOfItemAtPathError(filePath).fileSize();
							if (item.type == 'video') {
								return ImageSource.fromAsset(item.asset).then((source) => {
									fileMap[item.originalFilename].thumbnail = source;
								});
							}
						})
						.catch((error) => {
							console.log('Error copying file: ', error);
						})
				);
			} else {
				fileMap[item.originalFilename].filesize = fileManager.attributesOfItemAtPathError(fileMap[item.filename].path).fileSize();
				if (item.type == 'video') {
					promises.push(
						ImageSource.fromAsset(item.asset).then((source) => {
							fileMap[item.originalFilename].thumbnail = source;
						})
					);
				}
			}
			count++;
		}

		Promise.all(promises).then(async () => {
			const results: ImagePickerSelection[] = [];
			for (const key in fileMap) {
				results.push(fileMap[key]);
			}
			if (resolveWhenDismissed && !wasDismissed) {
				await closePromise;
			}
			resolvedFunction?.(results);
		});
	}
}

// visionOS has no QBImagePickerController build, so it uses PhotosUI's PHPickerViewController.
function createPHPickerController(options: Options): PHPickerViewController {
	if (typeof PHPickerViewController === 'undefined') {
		throw new Error('@nativescript/imagepicker on visionOS needs PhotosUI in the NativeScript runtime metadata, which a metadata generator targeting iOS leaves out.');
	}
	// Binding the configuration to the photo library is what makes PHPickerResult.assetIdentifier available.
	const config = PHPickerConfiguration.alloc().initWithPhotoLibrary(PHPhotoLibrary.sharedPhotoLibrary());
	if (options.mediaType === ImagePickerMediaType.Image) {
		config.filter = PHPickerFilter.imagesFilter;
	} else if (options.mediaType === ImagePickerMediaType.Video) {
		config.filter = PHPickerFilter.videosFilter;
	}
	config.selectionLimit = options.mode === 'single' ? 1 : options.maximumNumberOfSelection || 0;
	config.selection = PHPickerConfigurationSelection.Ordered;
	return PHPickerViewController.alloc().initWithConfiguration(config);
}

@NativeClass()
class ImagePickerPHPickerDelegate extends NSObject {
	_resolve: any;
	_reject: any;
	owner: WeakRef<ImagePicker>;

	// Exposed by selector rather than through ObjCProtocols, so this module loads even when PHPickerViewControllerDelegate is missing from the runtime metadata.
	static ObjCExposedMethods = {
		'picker:didFinishPicking:': { returns: interop.types.void, params: [UIViewController, NSArray] },
	};

	// Cancelling also arrives here, with no results.
	'picker:didFinishPicking:'(picker: PHPickerViewController, results: NSArray<PHPickerResult>): void {
		if (!results || results.count === 0) {
			picker.dismissViewControllerAnimatedCompletion(true, () => {
				this._reject?.(new Error('Canceled'));
				if (imagePicker) {
					imagePicker._cleanup();
				}
				imagePicker = null;
			});
			return;
		}
		this.collectResults(picker, results).catch((error) => {
			picker.dismissViewControllerAnimatedCompletion(true, null);
			this._reject?.(error);
		});
	}

	async collectResults(picker: PHPickerViewController, results: NSArray<PHPickerResult>) {
		for (let i = 0; i < results.count; i++) {
			const result = results.objectAtIndex(i);
			const phAsset = fetchAuthorizedPHAsset(result.assetIdentifier);
			let pickerSelection = phAsset ? await selectionFromPHAsset(phAsset) : null;
			if (!pickerSelection?.path) {
				pickerSelection = await selectionFromItemProvider(result.itemProvider);
			}
			fileMap[pickerSelection.originalFilename] = pickerSelection;
		}
		await finishPicking(picker, results.count, this._resolve);
	}

	static initWithOwner(owner: ImagePicker, resolve, reject) {
		const delegate = new ImagePickerPHPickerDelegate();
		delegate.owner = new WeakRef(owner);
		delegate._resolve = resolve;
		delegate._reject = reject;
		return delegate;
	}
}

// Fetching without library access would prompt for it; the item provider needs no access.
function fetchAuthorizedPHAsset(identifier: string): PHAsset {
	if (!identifier) {
		return null;
	}
	const status = PHPhotoLibrary.authorizationStatusForAccessLevel(PHAccessLevel.ReadWrite);
	if (status !== PHAuthorizationStatus.Authorized && status !== PHAuthorizationStatus.Limited) {
		return null;
	}
	const fetched = PHAsset.fetchAssetsWithLocalIdentifiersOptions(NSArray.arrayWithObject(identifier), null);
	return fetched.count > 0 ? fetched.firstObject : null;
}

function selectionFromItemProvider(provider: NSItemProvider): Promise<ImagePickerSelection> {
	const isVideo = provider.hasItemConformingToTypeIdentifier('public.movie');
	return new Promise<ImagePickerSelection>((resolve, reject) => {
		provider.loadFileRepresentationForTypeIdentifierCompletionHandler(isVideo ? 'public.movie' : 'public.image', (url, error) => {
			// The file at url is deleted when this handler returns, so it is copied synchronously.
			let copiedPath: string = null;
			let failure: string = error?.localizedDescription;
			if (url) {
				const extension = url.pathExtension;
				const name = provider.suggestedName ? (extension ? `${provider.suggestedName}.${extension}` : provider.suggestedName) : url.lastPathComponent;
				const folder = NSString.pathWithComponents([NSTemporaryDirectory(), 'imagepicker', NSUUID.UUID().UUIDString]);
				const fileManager = NSFileManager.defaultManager;
				try {
					fileManager.createDirectoryAtPathWithIntermediateDirectoriesAttributesError(folder, true, null);
					copiedPath = NSString.stringWithString(folder).stringByAppendingPathComponent(name);
					fileManager.copyItemAtPathToPathError(url.path, copiedPath);
				} catch (copyError) {
					copiedPath = null;
					failure = `${copyError}`;
				}
			}
			Utils.dispatchToMainThread(() => {
				if (!copiedPath) {
					reject(new Error(failure || 'Could not load the selected item.'));
				} else if (isVideo) {
					videoSelectionFromFile(copiedPath).then(resolve, reject);
				} else {
					resolve(selectionFromFile(copiedPath, new ImageAsset(copiedPath), 'image'));
				}
			});
		});
	});
}

function selectionFromFile(filePath: string, asset: ImageAsset, type: 'image' | 'video'): ImagePickerSelection {
	const filename = NSString.stringWithString(filePath).lastPathComponent;
	return { asset, type, filename, originalFilename: filename, filesize: 0, path: filePath };
}

function videoSelectionFromFile(filePath: string): Promise<ImagePickerSelection> {
	const avAsset = AVURLAsset.assetWithURL(NSURL.fileURLWithPath(filePath));
	const generator = AVAssetImageGenerator.assetImageGeneratorWithAsset(avAsset);
	generator.appliesPreferredTrackTransform = true;
	return new Promise<ImagePickerSelection>((resolve) => {
		generator.generateCGImageAsynchronouslyForTimeCompletionHandler(CMTimeMake(0, 1), (image) => {
			// The CGImage is only valid inside this handler.
			const frame = image ? UIImage.imageWithCGImage(image) : null;
			Utils.dispatchToMainThread(() => {
				// Like a PHAsset-backed video, the asset renders a preview frame.
				const selection = selectionFromFile(filePath, new ImageAsset(frame ?? filePath), 'video');
				selection.duration = Math.round(CMTimeGetSeconds(avAsset.duration)) || 0;
				resolve(selection);
			});
		});
	});
}

let imagePicker: ImagePicker;
export function create(options?: Options, hostView?: View): ImagePicker {
	imagePicker = new ImagePicker(options, hostView);
	return imagePicker;
}
