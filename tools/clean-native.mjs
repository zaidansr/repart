import {readdir,unlink,cp} from 'node:fs/promises'
for(const name of await readdir('dist-native/images')){
 if(name.endsWith('.webp.json'))await unlink('dist-native/images/'+name)
}
for(const font of ['manrope','dm-sans']){
 await cp('node_modules/@fontsource-variable/'+font+'/LICENSE','dist-native/'+font+'-LICENSE.txt')
}
