package et.tenapay.shop.backup;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Arrays;
import java.util.List;

import org.junit.jupiter.api.Test;

class CsvExportTest {

	@Test
	void startsWithByteOrderMarkForExcelAndAmharic() {
		String csv = CsvExport.build(List.of("name"), List.of(List.of("ሰላም")));
		assertThat(csv).startsWith("﻿");
		assertThat(csv).contains("ሰላም");
	}

	@Test
	void quotesCommasQuotesAndNewlines() {
		String csv = CsvExport.build(List.of("a"), List.of(
				Arrays.asList("x, y"), Arrays.asList("say \"hi\""), Arrays.asList("line1\nline2")));
		assertThat(csv).contains("\"x, y\"");
		assertThat(csv).contains("\"say \"\"hi\"\"\"");
		assertThat(csv).contains("\"line1\nline2\"");
	}

	@Test
	void neutralisesSpreadsheetFormulas() {
		assertThat(CsvExport.cell("=HYPERLINK(\"x\")")).startsWith("\"'=");
		assertThat(CsvExport.cell("+251911")).contains("'+251911");
		assertThat(CsvExport.cell("-5")).contains("'-5");
		assertThat(CsvExport.cell("@sum")).contains("'@sum");
	}

	@Test
	void nullsAreEmptyAndNumbersAreAsGiven() {
		assertThat(CsvExport.cell(null)).isEmpty();
		assertThat(CsvExport.cell(1250.00)).isEqualTo("1250.0");
		assertThat(CsvExport.cell(42)).isEqualTo("42");
	}

	@Test
	void rowsEndWithCrLf() {
		String csv = CsvExport.build(List.of("a", "b"), List.of(List.of(1, 2)));
		assertThat(csv).isEqualTo("﻿a,b\r\n1,2\r\n");
	}
}
