// Reads a semantic model's TMDL folder with Microsoft's Tabular Object Model,
// the library Power BI uses: syntax errors, unknown properties and
// relationships to missing columns fail here. DAX is not evaluated; that needs
// the data, in Power BI Desktop.
//
// dotnet run --project tools/tmdl-check -- <definition folder>

using Microsoft.AnalysisServices.Tabular;

if (args.Length != 1)
{
    Console.Error.WriteLine("usage: tmdl-check <semantic model definition folder>");
    return 2;
}

try
{
    var model = TmdlSerializer.DeserializeDatabaseFromFolder(args[0]).Model;
    Console.WriteLine(
        $"{args[0]}: {model.Tables.Count} tables, {model.Relationships.Count} relationships, " +
        $"{model.Tables.Sum(t => t.Measures.Count)} measures");
    return 0;
}
catch (Exception e)
{
    Console.Error.WriteLine($"{e.GetType().Name}: {e.Message}");
    return 1;
}
