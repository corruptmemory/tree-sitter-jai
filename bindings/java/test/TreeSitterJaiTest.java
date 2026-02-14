import io.github.treesitter.jtreesitter.Language;
import io.github.treesitter.jtreesitter.jai.TreeSitterJai;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

public class TreeSitterJaiTest {
    @Test
    public void testCanLoadLanguage() {
        assertDoesNotThrow(() -> new Language(TreeSitterJai.language()));
    }
}
