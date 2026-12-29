import java.io.*;
import java.util.*;
import java.util.zip.*;

public class FixApkZip {
    public static void main(String[] args) throws Exception {
        File srcApk = new File(args[0]);
        File dexFile = new File(args[1]);
        File dstApk = new File(args[2]);

        try (ZipFile zipIn = new ZipFile(srcApk);
             ZipOutputStream zipOut = new ZipOutputStream(new FileOutputStream(dstApk))) {

            Enumeration<? extends ZipEntry> entries = zipIn.entries();
            while (entries.hasMoreElements()) {
                ZipEntry inEntry = entries.nextElement();
                String name = inEntry.getName().replace('\\', '/');
                byte[] data;
                try (InputStream is = zipIn.getInputStream(inEntry)) {
                    data = is.readAllBytes();
                }

                ZipEntry outEntry = new ZipEntry(name);
                boolean storeUncompressed = name.equals("resources.arsc") || name.toLowerCase().endsWith(".png");
                if (storeUncompressed) {
                    CRC32 crc = new CRC32();
                    crc.update(data);
                    outEntry.setMethod(ZipEntry.STORED);
                    outEntry.setSize(data.length);
                    outEntry.setCompressedSize(data.length);
                    outEntry.setCrc(crc.getValue());
                } else {
                    outEntry.setMethod(ZipEntry.DEFLATED);
                }
                zipOut.putNextEntry(outEntry);
                zipOut.write(data);
                zipOut.closeEntry();
            }

            // Add classes.dex
            byte[] dexBytes;
            try (FileInputStream fis = new FileInputStream(dexFile)) {
                dexBytes = fis.readAllBytes();
            }
            ZipEntry dexEntry = new ZipEntry("classes.dex");
            dexEntry.setMethod(ZipEntry.DEFLATED);
            zipOut.putNextEntry(dexEntry);
            zipOut.write(dexBytes);
            zipOut.closeEntry();
        }
    }
}
