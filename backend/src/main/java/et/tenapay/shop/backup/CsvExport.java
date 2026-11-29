package et.tenapay.shop.backup;

import java.util.List;

/**
 * Builds CSV for the admin exports. UTF-8 with a byte-order mark so Excel reads Amharic correctly.
 * Cells that start with = + - @ (or a tab/CR) are prefixed with an apostrophe so a spreadsheet never runs them as formulas.
 */
public final class CsvExport {

	static final String BOM = "﻿";

	private CsvExport() {
	}

	public static String build(List<String> headers, List<List<Object>> rows) {
		StringBuilder out = new StringBuilder(BOM);
		line(out, headers.stream().map(h -> (Object) h).toList());
		for (List<Object> row : rows) {
			line(out, row);
		}
		return out.toString();
	}

	private static void line(StringBuilder out, List<Object> cells) {
		for (int i = 0; i < cells.size(); i++) {
			if (i > 0) {
				out.append(',');
			}
			out.append(cell(cells.get(i)));
		}
		out.append("\r\n");
	}

	static String cell(Object value) {
		if (value == null) {
			return "";
		}
		String text = String.valueOf(value);
		if (!text.isEmpty() && "=+-@\t\r".indexOf(text.charAt(0)) >= 0) {
			text = "'" + text;
		}
		boolean quote = text.contains(",") || text.contains("\"") || text.contains("\n") || text.contains("\r")
				|| text.startsWith("'");
		if (!quote) {
			return text;
		}
		return "\"" + text.replace("\"", "\"\"") + "\"";
	}
}
