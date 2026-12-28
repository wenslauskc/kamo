import * as DocumentPicker from 'expo-document-picker';
import { File as F } from 'expo-file-system';
import * as Picker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Said, type File } from '@/core/claude';

export interface Picked { name: string; uri: string; file?: File; text?: string }
/** Photos are made smaller before sending: still easy to read, far cheaper. */
async function photo(a: Picker.ImagePickerAsset): Promise<Picked> {
  const c = ImageManipulator.manipulate(a.uri), big = Math.max(a.width, a.height);
  if (big > 1600) c.resize(a.width > a.height ? { width: 1600 } : { height: 1600 });
  const r = await (await c.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
  return { name: 'Photo', uri: r.uri, file: { data: r.base64!, type: 'image/jpeg' } };
}
export async function takePhoto(): Promise<Picked | null> {
  if (!(await Picker.requestCameraPermissionsAsync()).granted) throw new Said('Kamo needs the camera for that. You can allow it in your phone’s settings.');
  const r = await Picker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
  return r.canceled ? null : photo(r.assets[0]);
}
export async function pickPhotos(many = false): Promise<Picked[]> {
  const r = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, allowsMultipleSelection: many, selectionLimit: many ? 10 : 1 });
  return r.canceled ? [] : Promise.all(r.assets.map(photo));
}
export async function pickFile(): Promise<Picked | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'text/*'], copyToCacheDirectory: true });
  const a = r.assets?.[0];
  if (r.canceled || !a) return null;
  const f = new F(a.uri), pdf = a.mimeType === 'application/pdf' || /\.pdf$/i.test(a.name);
  if ((a.size ?? 0) > 22e6) throw new Said('That file is over 22 MB. Try a smaller copy, or just the pages you need.', 'big');
  if (pdf) return { name: a.name, uri: a.uri, file: { data: await f.base64(), type: 'application/pdf' } };
  if (/\.(docx?|pptx?|xlsx?)$/i.test(a.name)) throw new Said('Save that as a PDF first, then add it.');
  return { name: a.name, uri: a.uri, text: await f.text() };
}
